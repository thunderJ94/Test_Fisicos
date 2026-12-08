import { construirOpcionesBd, parsearDatabaseUrl, resolverSsl } from './database.config.js';

const NEON = 'postgresql://neon_user:p%40ss%2Fw@ep-cool-pooler.eu-central-1.aws.neon.tech/paceia?sslmode=require&channel_binding=require';

describe('configuración de base de datos (Neon)', () => {
  it('descompone DATABASE_URL (decodifica la clave y ignora channel_binding)', () => {
    const c = parsearDatabaseUrl(NEON);
    expect(c).toMatchObject({ host: 'ep-cool-pooler.eu-central-1.aws.neon.tech', port: 5432, username: 'neon_user', password: 'p@ss/w', database: 'paceia', sslmode: 'require' });
  });
  it('NUNCA sincroniza el esquema y siempre verifica el certificado TLS', () => {
    const o = construirOpcionesBd({ NODE_ENV: 'production', DATABASE_URL: NEON }) as unknown as Record<string, unknown>;
    expect(o.synchronize).toBe(false);
    expect(o.ssl).toEqual({ rejectUnauthorized: true });
  });
  it('en producción rechaza desactivar TLS', () => {
    expect(() => resolverSsl({ DB_SSL: 'false' }, 'db.neon.tech', null, true)).toThrow();
    expect(() => resolverSsl({}, 'db.neon.tech', 'disable', true)).toThrow();
  });
  it('desarrollo local sin TLS; hosts remotos siempre con TLS', () => {
    expect(resolverSsl({}, 'localhost', null, false)).toBe(false);
    expect(resolverSsl({}, 'db.ejemplo.com', null, false)).toEqual({ rejectUnauthorized: true });
  });
  it('las migraciones prefieren la conexión directa DATABASE_URL_UNPOOLED', () => {
    const o = construirOpcionesBd({ DATABASE_URL: NEON, DATABASE_URL_UNPOOLED: 'postgresql://a:b@ep-cool.eu-central-1.aws.neon.tech/paceia?sslmode=require' }, { unpooled: true }) as unknown as { host: string };
    expect(o.host).toBe('ep-cool.eu-central-1.aws.neon.tech');
  });
  it('sigue funcionando con las variables DB_* de desarrollo', () => {
    const o = construirOpcionesBd({ DB_HOST: 'localhost', DB_PORT: '5433', DB_USER: 'u', DB_PASSWORD: 'p', DB_NAME: 'd' }) as unknown as Record<string, unknown>;
    expect(o).toMatchObject({ host: 'localhost', port: 5433, database: 'd', ssl: false });
  });
});
