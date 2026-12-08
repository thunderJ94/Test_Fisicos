import type { DataSourceOptions } from 'typeorm';

type Env = Record<string, string | undefined>;

const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

interface ConexionParseada {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  sslmode: string | null;
}

/**
 * Descompone la cadena de Neon con la API estándar URL (decodifica usuario/clave con caracteres especiales
 * e ignora parámetros que el driver no usa, como channel_binding).
 */
export function parsearDatabaseUrl(valor: string): ConexionParseada {
  const url = new URL(valor.trim());
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    sslmode: url.searchParams.get('sslmode'),
  };
}

/**
 * TLS hacia PostgreSQL. SIEMPRE verifica el certificado (rejectUnauthorized: true): no existe ninguna opción
 * para desactivar la verificación. Solo se permite conexión sin TLS fuera de producción y hacia hosts locales.
 */
export function resolverSsl(env: Env, host: string, sslmode: string | null, production: boolean) {
  const forzarSinSsl = env.DB_SSL?.trim().toLowerCase() === 'false' || sslmode === 'disable';
  if (forzarSinSsl) {
    if (production) throw new Error('En producción la conexión a PostgreSQL debe usar TLS (no se admite sslmode=disable ni DB_SSL=false).');
    return false as const;
  }
  const local = HOSTS_LOCALES.has(host);
  const pideSsl = env.DB_SSL?.trim().toLowerCase() === 'true' || (sslmode !== null && sslmode !== 'allow');
  if (!production && local && !pideSsl) return false as const;

  const ca = env.DB_SSL_CA?.trim();
  return ca ? { rejectUnauthorized: true, ca: ca.replace(/\\n/g, '\n') } : { rejectUnauthorized: true };
}

/**
 * Opciones de conexión únicas para la app (Nest) y para las migraciones (CLI).
 *  - Producción/Neon: DATABASE_URL. `unpooled: true` prefiere DATABASE_URL_UNPOOLED (conexión directa, recomendada para migrar).
 *  - Desarrollo local: DATABASE_URL o, como antes, DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME.
 *  - `synchronize` está fijado en false: el esquema solo cambia mediante migraciones.
 */
export function construirOpcionesBd(env: Env, opciones: { unpooled?: boolean } = {}): DataSourceOptions {
  const production = env.NODE_ENV === 'production';
  const urlCruda = (opciones.unpooled ? env.DATABASE_URL_UNPOOLED?.trim() : undefined) || env.DATABASE_URL?.trim();

  let conexion: ConexionParseada;
  if (urlCruda) {
    conexion = parsearDatabaseUrl(urlCruda);
  } else {
    conexion = {
      host: env.DB_HOST ?? 'localhost',
      port: Number(env.DB_PORT ?? 5432),
      username: env.DB_USER ?? '',
      password: env.DB_PASSWORD ?? '',
      database: env.DB_NAME ?? '',
      sslmode: null,
    };
  }

  const poolMax = Number(env.DB_POOL_MAX ?? 10);
  return {
    type: 'postgres',
    host: conexion.host,
    port: conexion.port,
    username: conexion.username,
    password: conexion.password,
    database: conexion.database,
    ssl: resolverSsl(env, conexion.host, conexion.sslmode, production),
    synchronize: false,
    migrationsTableName: 'typeorm_migrations',
    migrationsTransactionMode: 'each',
    logging: production ? ['error', 'warn'] : ['error', 'warn'],
    extra: {
      max: poolMax,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 20_000,
      keepAlive: true,
    },
  } as DataSourceOptions;
}
