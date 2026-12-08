import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Auditoría de accesos permanente:
 *  - Añade `usuario`, `rol` y `objetivo` (instantánea del momento del evento: el registro sobrevive aunque la cuenta cambie o se elimine).
 *  - Rellena esas columnas en los registros históricos a partir de la cuenta vinculada (solo donde estén vacías).
 *  - Elimina la clave foránea a `profesores` (profesor_id queda como referencia numérica histórica; borrar una cuenta ya no toca los logs).
 *  - `fechaHora` pasa a timestamptz (instante absoluto en UTC). Los valores existentes se interpretan como UTC.
 *  - Índices para el panel de administración.
 * No se elimina ningún registro ni ninguna columna.
 */
export class AuditoriaLogsAcceso1796428860000 implements MigrationInterface {
  name = 'AuditoriaLogsAcceso1796428860000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "logs_acceso" ADD COLUMN IF NOT EXISTS "usuario" character varying(150)`);
    await q.query(`ALTER TABLE "logs_acceso" ADD COLUMN IF NOT EXISTS "rol" character varying(20)`);
    await q.query(`ALTER TABLE "logs_acceso" ADD COLUMN IF NOT EXISTS "objetivo" character varying(150)`);

    await q.query(`
      UPDATE "logs_acceso" l
         SET "usuario" = CASE
                WHEN l."evento" IN ('PASSWORD_RESTABLECIDA_ADMIN','SOLICITUD_RECHAZADA','CUENTA_ESTUDIANTE_CREADA','PASSWORD_ESTUDIANTE_RESTABLECIDA')
                  THEN COALESCE(p."usuario", p."email", l."email")
                ELSE COALESCE(l."email", p."usuario", p."email")
              END,
             "rol" = r."nombreRol",
             "objetivo" = CASE
                WHEN l."evento" IN ('PASSWORD_RESTABLECIDA_ADMIN','SOLICITUD_RECHAZADA','CUENTA_ESTUDIANTE_CREADA','PASSWORD_ESTUDIANTE_RESTABLECIDA')
                  THEN left(l."email", 150)
                ELSE NULL
              END
        FROM "logs_acceso" l2
        LEFT JOIN "profesores" p ON p."id" = l2."profesor_id"
        LEFT JOIN "roles" r ON r."idRol" = p."rolId"
       WHERE l2."id" = l."id" AND l."usuario" IS NULL`);

    await q.query(`
      DO $$
      DECLARE c record;
      BEGIN
        FOR c IN SELECT conname FROM pg_constraint
                  WHERE conrelid = to_regclass('logs_acceso') AND contype = 'f'
        LOOP
          EXECUTE format('ALTER TABLE logs_acceso DROP CONSTRAINT %I', c.conname);
        END LOOP;
      END $$;`);

    await q.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema() AND table_name = 'logs_acceso'
                      AND column_name = 'fechaHora' AND data_type = 'timestamp without time zone') THEN
          ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" DROP DEFAULT;
          ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" TYPE timestamptz USING "fechaHora" AT TIME ZONE 'UTC';
        END IF;
      END $$;`);
    await q.query(`ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" SET DEFAULT now()`);

    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_logs_acceso_fechaHora" ON "logs_acceso" ("fechaHora" DESC)`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_logs_acceso_evento_fecha" ON "logs_acceso" ("evento", "fechaHora" DESC)`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_logs_acceso_usuario" ON "logs_acceso" (lower("usuario"))`);
  }

  /** Revierte solo tipo e índices; conserva columnas y registros (no se pierde auditoría). La FK no se restaura. */
  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS "IDX_logs_acceso_usuario"`);
    await q.query(`DROP INDEX IF EXISTS "IDX_logs_acceso_evento_fecha"`);
    await q.query(`DROP INDEX IF EXISTS "IDX_logs_acceso_fechaHora"`);
    await q.query(`ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" DROP DEFAULT`);
    await q.query(`ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" TYPE timestamp USING "fechaHora" AT TIME ZONE 'UTC'`);
    await q.query(`ALTER TABLE "logs_acceso" ALTER COLUMN "fechaHora" SET DEFAULT CURRENT_TIMESTAMP`);
  }
}
