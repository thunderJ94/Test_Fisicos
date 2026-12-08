import { construirOrigenesPermitidos } from './cors.js';
import { parseTrustProxy } from './proxy.js';
import { normalizarUsuarioAdmin, validarUsuarioAdmin } from '../auth/utils/admin-inicial.js';

const PLACEHOLDER = /^(CAMBIAR|PEGA|TU_|CHANGE|REPLACE|EJEMPLO)/i;

export const esProduccion = (env: Record<string, unknown>) => env.NODE_ENV === 'production';

/**
 * Valida las variables de entorno al arrancar (se pasa a ConfigModule.forRoot({ validate })).
 * En producción el servidor NO arranca si falta algo crítico: es preferible fallar al desplegar
 * que ejecutarse con una configuración insegura. Los mensajes nunca incluyen valores secretos.
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const env = config as Record<string, string | undefined>;
  const produccion = esProduccion(config);
  const errores: string[] = [];

  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    errores.push('NODE_ENV debe ser development, production o test.');
  }
  if (env.PORT !== undefined && env.PORT !== '' && !/^\d{1,5}$/.test(env.PORT)) {
    errores.push('PORT debe ser un número.');
  }

  const tieneUrl = !!env.DATABASE_URL?.trim();
  if (tieneUrl) {
    try {
      const u = new URL(env.DATABASE_URL!.trim());
      if (u.protocol !== 'postgres:' && u.protocol !== 'postgresql:') errores.push('DATABASE_URL debe empezar por postgresql://');
    } catch {
      errores.push('DATABASE_URL no es una URL válida.');
    }
  } else if (produccion) {
    errores.push('DATABASE_URL es obligatoria en producción (cadena de conexión de Neon).');
  } else if (!env.DB_HOST || !env.DB_USER || !env.DB_NAME) {
    errores.push('Define DATABASE_URL o bien DB_HOST, DB_USER, DB_PASSWORD y DB_NAME.');
  }
  if (produccion && env.DB_SSL?.trim().toLowerCase() === 'false') {
    errores.push('DB_SSL=false no está permitido en producción.');
  }

  const jwt = env.JWT_SECRET?.trim();
  if (!jwt) {
    errores.push('JWT_SECRET es obligatorio.');
  } else if (produccion && (jwt.length < 32 || PLACEHOLDER.test(jwt))) {
    errores.push('JWT_SECRET debe ser un secreto aleatorio de al menos 32 caracteres (no el valor de ejemplo).');
  }
  if (env.JWT_EXPIRES_IN && !/^\d+\s?(s|m|h|d)?$/i.test(env.JWT_EXPIRES_IN.trim())) {
    errores.push('JWT_EXPIRES_IN no es válido (ejemplos: 900, 30m, 1h).');
  }

  try {
    const origenes = construirOrigenesPermitidos(env, produccion);
    if (produccion && origenes.length === 0) {
      errores.push('Define FRONTEND_URL (y opcionalmente CORS_ORIGINS): sin orígenes autorizados el frontend no podrá conectarse.');
    }
  } catch (e) {
    errores.push((e as Error).message);
  }

  try {
    parseTrustProxy(env.TRUST_PROXY, produccion);
  } catch (e) {
    errores.push((e as Error).message);
  }

  const turnstile = env.TURNSTILE_SECRET_KEY?.trim();
  if (produccion && (!turnstile || PLACEHOLDER.test(turnstile))) {
    errores.push('TURNSTILE_SECRET_KEY es obligatoria en producción (Secret Key del widget de Cloudflare).');
  }

  const adminUser = normalizarUsuarioAdmin(env.ADMIN_USER);
  const adminPassword = env.ADMIN_PASSWORD;
  if (produccion) {
    if (!!adminUser !== !!adminPassword) {
      errores.push('ADMIN_USER y ADMIN_PASSWORD deben definirse juntos (o ninguno, si ya existe una cuenta ADMIN).');
    }
    if (adminUser) errores.push(...validarUsuarioAdmin(adminUser));
  }

  if (produccion && env.ENABLE_API_DOCS?.trim().toLowerCase() === 'true' && !env.DOCS_PASSWORD?.trim()) {
    errores.push('ENABLE_API_DOCS=true en producción exige DOCS_USER y DOCS_PASSWORD (acceso con contraseña).');
  }

  for (const nombre of ['RATE_LIMIT_GENERAL_MAX', 'RATE_LIMIT_LOGIN_MAX', 'RATE_LIMIT_LOGIN_FALLOS_MAX', 'DB_POOL_MAX']) {
    const v = env[nombre];
    if (v !== undefined && v !== '' && !/^[1-9]\d*$/.test(v)) errores.push(`${nombre} debe ser un entero positivo.`);
  }

  if (errores.length > 0) {
    throw new Error(`Configuración de entorno inválida:\n - ${errores.join('\n - ')}`);
  }
  return config;
}
