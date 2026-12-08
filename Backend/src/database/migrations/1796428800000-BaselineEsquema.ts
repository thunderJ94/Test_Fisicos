import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración base. Es IDEMPOTENTE y NO DESTRUCTIVA:
 *  - Base limpia (p. ej. Neon recién creada): crea todas las tablas del esquema actual.
 *  - Base existente (creada antes con synchronize): no toca tablas ni datos; solo añade lo que falte
 *    (columnas e índices únicos introducidos por las migraciones manuales 001 y 002).
 * No se elimina ninguna tabla, columna ni fila.
 */
export class BaselineEsquema1796428800000 implements MigrationInterface {
  name = 'BaselineEsquema1796428800000';

  /** Crea un índice único solo si la tabla no tiene ya uno (o una restricción UNIQUE) sobre esas columnas. */
  private async asegurarUnico(q: QueryRunner, tabla: string, columnas: string[], nombre: string) {
    const existe = await q.query(
      `SELECT 1
         FROM pg_index i
         JOIN pg_class t ON t.oid = i.indrelid
         JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = current_schema()
          AND t.relname = $1
          AND i.indisunique
          AND i.indnatts = $2
          AND (SELECT array_agg(a.attname::text ORDER BY a.attname::text)
                 FROM pg_attribute a
                WHERE a.attrelid = t.oid AND a.attnum = ANY (i.indkey)) = $3::text[]
        LIMIT 1`,
      [tabla, columnas.length, [...columnas].sort()],
    );
    if (existe.length === 0) {
      const lista = columnas.map((c) => `"${c}"`).join(', ');
      await q.query(`CREATE UNIQUE INDEX IF NOT EXISTS "${nombre}" ON "${tabla}" (${lista})`);
    }
  }

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE IF NOT EXISTS "roles" (
        "idRol" SERIAL NOT NULL,
        "nombreRol" character varying(20) NOT NULL,
        CONSTRAINT "PK_roles_idRol" PRIMARY KEY ("idRol"),
        CONSTRAINT "UQ_roles_nombreRol" UNIQUE ("nombreRol")
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "profesores" (
        "id" SERIAL NOT NULL,
        "nombreCompleto" character varying(150) NOT NULL,
        "nombre" character varying(100),
        "apellido" character varying(100),
        "email" character varying,
        "usuario" character varying(30),
        "passwordHash" character varying NOT NULL,
        "rolId" integer,
        "estudianteId" integer,
        "debeCambiarPassword" boolean NOT NULL DEFAULT false,
        "tokenVersion" integer NOT NULL DEFAULT 0,
        "passwordActualizadaEn" TIMESTAMP,
        "intentoFallidos" integer NOT NULL DEFAULT 0,
        "bloqueadoHasta" TIMESTAMP,
        "resetToken" character varying,
        "resetTokenExpira" character varying,
        "activo" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_profesores_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_profesores_rolId" FOREIGN KEY ("rolId") REFERENCES "roles"("idRol") ON DELETE SET NULL
      )`);
    await q.query(`ALTER TABLE "profesores" ADD COLUMN IF NOT EXISTS "usuario" character varying(30)`);
    await q.query(`ALTER TABLE "profesores" ADD COLUMN IF NOT EXISTS "debeCambiarPassword" boolean NOT NULL DEFAULT false`);
    await q.query(`ALTER TABLE "profesores" ADD COLUMN IF NOT EXISTS "tokenVersion" integer NOT NULL DEFAULT 0`);
    await q.query(`ALTER TABLE "profesores" ADD COLUMN IF NOT EXISTS "passwordActualizadaEn" TIMESTAMP`);
    await q.query(`ALTER TABLE "profesores" ALTER COLUMN "email" DROP NOT NULL`);
    await q.query(`
      UPDATE "profesores"
         SET "usuario" = left(regexp_replace(lower(coalesce(nullif("nombreCompleto", ''), 'usuario')), '[^a-z0-9]+', '.', 'g'), 20)
                         || '.' || "id"::text
       WHERE "usuario" IS NULL`);
    await this.asegurarUnico(q, 'profesores', ['email'], 'UQ_profesores_email');
    await this.asegurarUnico(q, 'profesores', ['usuario'], 'UQ_profesores_usuario');
    await this.asegurarUnico(q, 'profesores', ['estudianteId'], 'UQ_profesores_estudianteId');

    await q.query(`
      CREATE TABLE IF NOT EXISTS "cursos" (
        "idCurso" SERIAL NOT NULL,
        "nombre" character varying(150) NOT NULL,
        "gestion" character varying(50) NOT NULL,
        "profesorId" integer NOT NULL,
        "activo" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_cursos_idCurso" PRIMARY KEY ("idCurso"),
        CONSTRAINT "FK_cursos_profesorId" FOREIGN KEY ("profesorId") REFERENCES "profesores"("id") ON DELETE CASCADE
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "estudiantes" (
        "idEstudiante" SERIAL NOT NULL,
        "cursoId" integer NOT NULL,
        "nombre" character varying(100) NOT NULL,
        "apellidos" character varying(100) NOT NULL,
        "fechaNacimiento" date NOT NULL,
        "genero" character varying(10) NOT NULL,
        "pesoKg" numeric(5,2) NOT NULL,
        "estatura" numeric(5,2) NOT NULL,
        "observacionesMedicas" text,
        "alergias" text,
        "restriccionesFisicas" text,
        "activo" boolean NOT NULL DEFAULT true,
        "cratedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updateAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_estudiantes_idEstudiante" PRIMARY KEY ("idEstudiante"),
        CONSTRAINT "FK_estudiantes_cursoId" FOREIGN KEY ("cursoId") REFERENCES "cursos"("idCurso") ON DELETE CASCADE
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "tipos_test" (
        "idTipoTest" SERIAL NOT NULL,
        "nombre" character varying(100) NOT NULL,
        "descripcion" text,
        "unidadesMedida" character varying(50) NOT NULL,
        CONSTRAINT "PK_tipos_test_idTipoTest" PRIMARY KEY ("idTipoTest"),
        CONSTRAINT "UQ_tipos_test_nombre" UNIQUE ("nombre")
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "sala_test" (
        "idSala" SERIAL NOT NULL,
        "titulo" character varying(150) NOT NULL,
        "cursoId" integer NOT NULL,
        "tipoTestId" integer NOT NULL,
        "activa" boolean NOT NULL DEFAULT true,
        "fechaCreacion" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sala_test_idSala" PRIMARY KEY ("idSala"),
        CONSTRAINT "FK_sala_test_tipoTestId" FOREIGN KEY ("tipoTestId") REFERENCES "tipos_test"("idTipoTest") ON DELETE RESTRICT,
        CONSTRAINT "FK_sala_test_cursoId" FOREIGN KEY ("cursoId") REFERENCES "cursos"("idCurso") ON DELETE CASCADE
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "participaciones_test" (
        "idParticipacion" SERIAL NOT NULL,
        "salaId" integer NOT NULL,
        "estudianteId" integer NOT NULL,
        "tiempoSegundos" double precision,
        "distanciaMetros" double precision,
        "frecuenciaCardiacaFinal" double precision,
        "etapaCompletadas" integer,
        "vo2MaxCalculado" numeric(6,2),
        "valoracion" character varying(50),
        "completado" boolean NOT NULL DEFAULT false,
        "fechaRegistro" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_participaciones_test_id" PRIMARY KEY ("idParticipacion"),
        CONSTRAINT "UQ_participaciones_test_sala_estudiante" UNIQUE ("salaId", "estudianteId"),
        CONSTRAINT "FK_participaciones_test_salaId" FOREIGN KEY ("salaId") REFERENCES "sala_test"("idSala") ON DELETE CASCADE,
        CONSTRAINT "FK_participaciones_test_estudianteId" FOREIGN KEY ("estudianteId") REFERENCES "estudiantes"("idEstudiante") ON DELETE CASCADE
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "insignias_estudiante" (
        "id" SERIAL NOT NULL,
        "estudianteId" integer NOT NULL,
        "codigo" character varying(40) NOT NULL,
        "participacionId" integer,
        "fechaObtenida" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_insignias_estudiante_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_insignias_estudiante_codigo" UNIQUE ("estudianteId", "codigo"),
        CONSTRAINT "FK_insignias_estudiante_estudianteId" FOREIGN KEY ("estudianteId") REFERENCES "estudiantes"("idEstudiante") ON DELETE CASCADE
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "logs_acceso" (
        "id" SERIAL NOT NULL,
        "profesor_id" integer,
        "email" character varying(150),
        "ip" character varying(45),
        "evento" character varying(50) NOT NULL,
        "browser" text,
        "fechaHora" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_logs_acceso_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_logs_acceso_profesor_id" FOREIGN KEY ("profesor_id") REFERENCES "profesores"("id") ON DELETE SET NULL
      )`);

    await q.query(`
      CREATE TABLE IF NOT EXISTS "solicitudes_recuperacion" (
        "id" SERIAL NOT NULL,
        "profesorId" integer NOT NULL,
        "estado" character varying(20) NOT NULL DEFAULT 'PENDIENTE',
        "fechaSolicitud" TIMESTAMP NOT NULL DEFAULT now(),
        "ipSolicitud" character varying(45),
        "resueltaPorId" integer,
        "fechaResolucion" TIMESTAMP,
        CONSTRAINT "PK_solicitudes_recuperacion_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_solicitudes_recuperacion_profesorId" FOREIGN KEY ("profesorId") REFERENCES "profesores"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_solicitudes_recuperacion_resueltaPorId" FOREIGN KEY ("resueltaPorId") REFERENCES "profesores"("id") ON DELETE SET NULL
      )`);
    await q.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_solicitud_pendiente_por_profesor"
        ON "solicitudes_recuperacion" ("profesorId") WHERE "estado" = 'PENDIENTE'`);
  }

  /** Intencionalmente no destructivo: revertir la base NO elimina tablas ni datos. */
  public async down(): Promise<void> {
    throw new Error('La migración base no se revierte automáticamente (evita pérdida de datos). Restaura desde un respaldo si es necesario.');
  }
}
