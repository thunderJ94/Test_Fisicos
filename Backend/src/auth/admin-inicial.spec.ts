import { AuthService } from './auth.service.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

vi.mock('bcrypt', () => ({
  hash: vi.fn(async (v: string) => `hash:${v}`),
  compare: vi.fn(async (v: string, h: string) => h === `hash:${v}`),
}));

type Cuenta = Record<string, unknown>;

/** Simula el repositorio de cuentas, la transacción con bloqueo consultivo y el servicio de roles. */
function crear(opciones: { env?: Record<string, string | undefined>; cuentas?: Cuenta[]; guardarFalla?: boolean } = {}) {
  const cuentas: Cuenta[] = opciones.cuentas ? [...opciones.cuentas] : [];
  const consultas: string[] = [];
  const repo = {
    create: (v: Cuenta) => v,
    findOne: vi.fn(async ({ where }: { where: Cuenta }) =>
      cuentas.find((c) => Object.entries(where).every(([k, v]) => c[k] === v)) ?? null),
    save: vi.fn(async (v: Cuenta) => {
      if (opciones.guardarFalla) throw Object.assign(new Error('boom con datos internos'), { code: 'XX000' });
      cuentas.push(v);
      return v;
    }),
  };
  const manager = {
    query: vi.fn(async (sql: string) => { consultas.push(sql); }),
    getRepository: () => repo,
    transaction: async (fn: (m: unknown) => Promise<void>) => fn(manager),
  };
  const cuentasRepo = { ...repo, manager };
  const env = opciones.env ?? {};
  const config = { get: (k: string) => env[k] };
  const rolService = { sembrarRoles: vi.fn(async () => undefined), findByNombre: vi.fn(async () => ({ idRol: 1, nombreRol: TipoRol.ADMIN })) };
  const svc = new AuthService(cuentasRepo as never, {} as never, {} as never, config as never, rolService as never, {} as never, {} as never, {} as never, {} as never);
  return { svc, cuentas, repo, consultas, rolService };
}

const PROD = { NODE_ENV: 'production' };
const FUERTE = 'Qué#Fuerte2026Colegio';

describe('creación del administrador inicial', () => {
  it('sin ADMIN y con credenciales válidas en producción: crea UNA cuenta ADMIN con hash bcrypt (no texto plano)', async () => {
    const { svc, cuentas, consultas } = crear({ env: { ...PROD, ADMIN_USER: ' Admin.Colegio ', ADMIN_PASSWORD: FUERTE } });
    await svc.onModuleInit();
    expect(cuentas).toHaveLength(1);
    expect(cuentas[0]).toMatchObject({ usuario: 'admin.colegio', rolId: 1, activo: true, passwordHash: `hash:${FUERTE}` });
    expect(cuentas[0].passwordHash).not.toBe(FUERTE);
    expect(consultas[0]).toContain('pg_advisory_xact_lock');
  });

  it('ya existe un ADMIN: se conserva sin tocar su contraseña ni su usuario, aunque haya otras credenciales en el entorno', async () => {
    const admin = { id: 1, rolId: 1, usuario: 'jefe', passwordHash: 'hash:Original#2026', activo: true, tokenVersion: 3 };
    const { svc, cuentas, repo } = crear({ env: { ...PROD, ADMIN_USER: 'otro', ADMIN_PASSWORD: FUERTE }, cuentas: [admin] });
    await svc.onModuleInit();
    expect(cuentas).toHaveLength(1);
    expect(cuentas[0]).toEqual({ id: 1, rolId: 1, usuario: 'jefe', passwordHash: 'hash:Original#2026', activo: true, tokenVersion: 3 });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('ya existe un ADMIN y no hay variables ADMIN en producción: arranca sin error', async () => {
    const { svc, repo } = crear({ env: PROD, cuentas: [{ id: 1, rolId: 1, usuario: 'jefe', activo: true }] });
    await expect(svc.onModuleInit()).resolves.toBeUndefined();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('arrancar dos veces no duplica el administrador (idempotente)', async () => {
    const { svc, cuentas } = crear({ env: { ...PROD, ADMIN_USER: 'admin', ADMIN_PASSWORD: FUERTE } });
    await svc.onModuleInit();
    await svc.onModuleInit();
    expect(cuentas).toHaveLength(1);
  });

  it.each([
    ['sin ADMIN_USER ni ADMIN_PASSWORD', {}],
    ['sin ADMIN_PASSWORD', { ADMIN_USER: 'admin' }],
    ['sin ADMIN_USER', { ADMIN_PASSWORD: FUERTE }],
    ['contraseña débil', { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'abc' }],
    ['contraseña común', { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'Password123' }],
    ['contraseña con el valor de ejemplo', { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'DEFINE_UNA_CONTRASENA_FUERTE_2026' }],
    ['contraseña que contiene el usuario', { ADMIN_USER: 'directora', ADMIN_PASSWORD: 'Directora#2026' }],
  ])('producción, sin ADMIN existente, %s → el arranque FALLA y no se crea nada', async (_caso, extra) => {
    const { svc, cuentas } = crear({ env: { ...PROD, ...extra } });
    await expect(svc.onModuleInit()).rejects.toThrow('No existe ninguna cuenta ADMIN');
    expect(cuentas).toHaveLength(0);
  });

  it('el error de arranque nunca contiene la contraseña', async () => {
    const { svc } = crear({ env: { ...PROD, ADMIN_USER: 'admin', ADMIN_PASSWORD: 'corta1A' } });
    const e = (await svc.onModuleInit().catch((x: unknown) => x)) as Error;
    expect(e.message).not.toContain('corta1A');
  });

  it('producción: si ADMIN_USER ya lo usa una cuenta que no es ADMIN, falla el arranque y no se toca esa cuenta', async () => {
    const profe = { id: 9, rolId: 2, usuario: 'admin', passwordHash: 'hash:x' };
    const { svc, cuentas } = crear({ env: { ...PROD, ADMIN_USER: 'admin', ADMIN_PASSWORD: FUERTE }, cuentas: [profe] });
    await expect(svc.onModuleInit()).rejects.toThrow('No existe ninguna cuenta ADMIN');
    expect(cuentas).toEqual([profe]);
  });

  it('producción: si falla el guardado, el arranque falla sin filtrar el detalle interno', async () => {
    const { svc } = crear({ env: { ...PROD, ADMIN_USER: 'admin', ADMIN_PASSWORD: FUERTE }, guardarFalla: true });
    const e = (await svc.onModuleInit().catch((x: unknown) => x)) as Error;
    expect(e.message).toContain('No existe ninguna cuenta ADMIN');
    expect(e.message).not.toContain('datos internos');
  });

  describe('desarrollo (se conserva el comportamiento anterior)', () => {
    it('sin credenciales: arranca y no crea nada', async () => {
      const { svc, cuentas } = crear({ env: { NODE_ENV: 'development' } });
      await expect(svc.onModuleInit()).resolves.toBeUndefined();
      expect(cuentas).toHaveLength(0);
    });
    it('con credenciales: crea el ADMIN aunque la contraseña sea sencilla', async () => {
      const { svc, cuentas } = crear({ env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'admin' } });
      await svc.onModuleInit();
      expect(cuentas).toHaveLength(1);
    });
    it('usuario ocupado por otra cuenta: avisa y arranca', async () => {
      const { svc, cuentas } = crear({ env: { ADMIN_USER: 'admin', ADMIN_PASSWORD: 'admin' }, cuentas: [{ id: 9, rolId: 2, usuario: 'admin' }] });
      await expect(svc.onModuleInit()).resolves.toBeUndefined();
      expect(cuentas).toHaveLength(1);
    });
  });
});
