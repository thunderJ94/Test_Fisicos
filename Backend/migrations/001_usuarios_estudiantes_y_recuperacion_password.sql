-- ============================================================================
-- Migración 001 — Usuarios de estudiantes (sin correo) y recuperación de contraseña de profesores
--
-- El proyecto usa `synchronize: true` (app.module.ts): en desarrollo TypeORM aplica estos cambios solo
-- al arrancar. Este script es el equivalente MANUAL e IDEMPOTENTE para entornos donde `synchronize`
-- esté desactivado (producción). Es aditivo: no borra ni modifica datos existentes.
-- Ejecutar con:  psql -U <usuario> -d <base> -f migrations/001_usuarios_estudiantes_y_recuperacion_password.sql
-- ============================================================================
BEGIN;

-- 1) profesores (tabla de cuentas): usuario de estudiante, correo opcional y control de contraseñas
ALTER TABLE profesores ADD COLUMN IF NOT EXISTS "usuario" varchar(30);
ALTER TABLE profesores ADD COLUMN IF NOT EXISTS "debeCambiarPassword" boolean NOT NULL DEFAULT false;
ALTER TABLE profesores ADD COLUMN IF NOT EXISTS "tokenVersion" integer NOT NULL DEFAULT 0;
ALTER TABLE profesores ADD COLUMN IF NOT EXISTS "passwordActualizadaEn" timestamp NULL;

-- El correo deja de ser obligatorio: las cuentas de estudiante nuevas ingresan solo con usuario.
-- (La restricción UNIQUE existente se mantiene; PostgreSQL permite varios NULL.)
ALTER TABLE profesores ALTER COLUMN "email" DROP NOT NULL;

-- 2) Unicidad: un usuario no se repite y un estudiante tiene como máximo UNA cuenta
CREATE UNIQUE INDEX IF NOT EXISTS "UQ_profesores_usuario" ON profesores ("usuario");
CREATE UNIQUE INDEX IF NOT EXISTS "UQ_profesores_estudianteId" ON profesores ("estudianteId");

-- 3) Solicitudes de recuperación de contraseña de profesores (no almacena contraseñas)
CREATE TABLE IF NOT EXISTS solicitudes_recuperacion (
  "id"               SERIAL PRIMARY KEY,
  "profesorId"       integer NOT NULL REFERENCES profesores ("id") ON DELETE CASCADE,
  "estado"           varchar(20) NOT NULL DEFAULT 'PENDIENTE',
  "fechaSolicitud"   timestamp NOT NULL DEFAULT now(),
  "ipSolicitud"      varchar(45) NULL,
  "resueltaPorId"    integer NULL REFERENCES profesores ("id") ON DELETE SET NULL,
  "fechaResolucion"  timestamp NULL
);

-- Máximo UNA solicitud pendiente por profesor (evita duplicados)
CREATE UNIQUE INDEX IF NOT EXISTS "uq_solicitud_pendiente_por_profesor"
  ON solicitudes_recuperacion ("profesorId")
  WHERE "estado" = 'PENDIENTE';

COMMIT;
