import { validateEnv } from './env.validation.js';

const OK_PROD = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://u:p@ep-x-pooler.eu.aws.neon.tech/db?sslmode=require',
  JWT_SECRET: 'x'.repeat(48),
  FRONTEND_URL: 'https://app.vercel.app',
  TURNSTILE_SECRET_KEY: 'secreto-real-de-turnstile',
};

describe('validateEnv', () => {
  it('acepta una configuración de producción completa', () => {
    expect(() => validateEnv({ ...OK_PROD })).not.toThrow();
  });
  it.each(['DATABASE_URL', 'JWT_SECRET', 'FRONTEND_URL', 'TURNSTILE_SECRET_KEY'])('producción sin %s → no arranca', (clave) => {
    const env: Record<string, string | undefined> = { ...OK_PROD };
    delete env[clave];
    expect(() => validateEnv(env)).toThrow(clave);
  });
  it('rechaza un JWT_SECRET corto o de ejemplo en producción', () => {
    expect(() => validateEnv({ ...OK_PROD, JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
    expect(() => validateEnv({ ...OK_PROD, JWT_SECRET: 'CAMBIAR_POR_UN_SECRETO_ALEATORIO_LARGO_123456789' })).toThrow('JWT_SECRET');
  });
  it('rechaza DB_SSL=false y TRUST_PROXY=true en producción', () => {
    expect(() => validateEnv({ ...OK_PROD, DB_SSL: 'false' })).toThrow('DB_SSL');
    expect(() => validateEnv({ ...OK_PROD, TRUST_PROXY: 'true' })).toThrow('TRUST_PROXY');
  });
  it('exige contraseña si se exponen los docs en producción', () => {
    expect(() => validateEnv({ ...OK_PROD, ENABLE_API_DOCS: 'true' })).toThrow('DOCS_PASSWORD');
    expect(() => validateEnv({ ...OK_PROD, ENABLE_API_DOCS: 'true', DOCS_PASSWORD: 'algo' })).not.toThrow();
  });
  it('no incluye valores secretos en los mensajes de error', () => {
    try {
      validateEnv({ ...OK_PROD, JWT_SECRET: 'abc' });
    } catch (e) {
      expect((e as Error).message).not.toContain('abc');
      expect((e as Error).message).not.toContain('p@ep');
    }
  });
  it('desarrollo: basta con JWT_SECRET y datos de BD locales', () => {
    expect(() => validateEnv({ JWT_SECRET: 'dev', DB_HOST: 'localhost', DB_USER: 'postgres', DB_NAME: 'x' })).not.toThrow();
  });
  describe('ADMIN inicial', () => {
    it('producción sin ADMIN_USER/ADMIN_PASSWORD arranca la validación (el ADMIN puede existir ya en la BD)', () => {
      expect(() => validateEnv({ ...OK_PROD })).not.toThrow();
    });
    it('producción con ADMIN_USER y ADMIN_PASSWORD juntos es válido', () => {
      expect(() => validateEnv({ ...OK_PROD, ADMIN_USER: 'admin', ADMIN_PASSWORD: 'Qué#Fuerte2026' })).not.toThrow();
    });
    it('producción con solo una de las dos variables → no arranca', () => {
      expect(() => validateEnv({ ...OK_PROD, ADMIN_USER: 'admin' })).toThrow('ADMIN_PASSWORD');
      expect(() => validateEnv({ ...OK_PROD, ADMIN_PASSWORD: 'Qué#Fuerte2026' })).toThrow('ADMIN_USER');
    });
    it('producción con ADMIN_USER de formato inválido → no arranca', () => {
      expect(() => validateEnv({ ...OK_PROD, ADMIN_USER: 'a b', ADMIN_PASSWORD: 'Qué#Fuerte2026' })).toThrow('ADMIN_USER');
    });
    it('el error nunca incluye la contraseña', () => {
      try {
        validateEnv({ ...OK_PROD, ADMIN_USER: 'a b', ADMIN_PASSWORD: 'Secreta#Unica2026' });
      } catch (e) {
        expect((e as Error).message).not.toContain('Secreta#Unica2026');
      }
    });
    it('desarrollo: las variables ADMIN son opcionales y no se exigen juntas', () => {
      expect(() => validateEnv({ JWT_SECRET: 'dev', DB_HOST: 'localhost', DB_USER: 'postgres', DB_NAME: 'x', ADMIN_USER: 'admin' })).not.toThrow();
    });
  });
});
