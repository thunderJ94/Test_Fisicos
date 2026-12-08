-- Migración idempotente: acceso interno por nombre de usuario.
-- Conserva los correos históricos y todas las relaciones/datos.
ALTER TABLE IF EXISTS profesores
  ADD COLUMN IF NOT EXISTS "usuario" varchar(30);

-- Los usuarios históricos reciben un identificador determinista derivado de su nombre
-- y del ID; el sufijo evita colisiones. Las cuentas con usuario ya definido no cambian.
UPDATE profesores
SET "usuario" = left(
  regexp_replace(lower(coalesce(nullif("nombreCompleto", ''), 'usuario')), '[^a-z0-9]+', '.', 'g'),
  20
) || '.' || "id"::text
WHERE "usuario" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_profesores_usuario"
  ON profesores ("usuario")
  WHERE "usuario" IS NOT NULL;

-- Garantiza que el campo de correo ya no sea obligatorio para cuentas nuevas.
ALTER TABLE IF EXISTS profesores
  ALTER COLUMN "email" DROP NOT NULL;
