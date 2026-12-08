import { DataSource } from 'typeorm';
import { construirOpcionesBd } from '../config/database.config.js';
import { MIGRACIONES } from './migrations/index.js';

/** DataSource para migraciones (sin entidades: las migraciones son SQL). Prefiere DATABASE_URL_UNPOOLED. */
export function crearDataSourceMigraciones(env: Record<string, string | undefined> = process.env) {
  return new DataSource({
    ...construirOpcionesBd(env, { unpooled: true }),
    migrations: MIGRACIONES,
  } as ConstructorParameters<typeof DataSource>[0]);
}
