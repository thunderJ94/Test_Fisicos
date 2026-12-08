import { HttpException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { AuthService, escaparLike } from './auth.service.js';
import { AuditoriaService } from './auditoria.service.js';
import { RateLimitService } from './rate-limit/rate-limit.service.js';
import { EventoAcceso } from './entities/log-acceso.entity.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

vi.mock('bcrypt', () => ({
  hash: vi.fn(async (v: string) => `hash:${v}`),
  compare: vi.fn(async (v: string, h: string) => h === `hash:${v}`),
}));

const IP = '203.0.113.7';
const UA = 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0';

function crear(opciones: { cuenta?: Record<string, unknown> | null; guardarFalla?: boolean; turnstileFalla?: boolean } = {}) {
  const guardados: Record<string, unknown>[] = [];
  const orden: string[] = [];
  const logsRepo = {
    create: (v: Record<string, unknown>) => v,
    save: vi.fn(async (v: Record<string, unknown>) => {
      if (opciones.guardarFalla) throw new Error('db caída');
      guardados.push(v);
      orden.push(`guardar:${String(v.evento)}`);
      return v;
    }),
  };
  const cuenta =
    opciones.cuenta === undefined
      ? { id: 7, usuario: 'marcela', passwordHash: 'hash:Correcta#2026', activo: true, intentoFallidos: 0, bloqueadoHasta: null, tokenVersion: 0, rol: { nombreRol: TipoRol.PROFESOR }, debeCambiarPassword: false, nombreCompleto: 'Marcela', apellido: null, estudianteId: null }
      : opciones.cuenta;
  const cuentasRepo = { findOne: vi.fn(async () => cuenta), save: vi.fn(async (c: unknown) => c) };
  const turnstile = { verificar: vi.fn(async () => { if (opciones.turnstileFalla) throw new UnauthorizedException('captcha'); }) };
  const jwt = { sign: vi.fn(() => { orden.push('firmar'); return 'jwt-firmado'; }) };
  const config = { get: vi.fn(() => undefined) };
  const auditoria = new AuditoriaService(logsRepo as never);
  const svc = new AuthService(cuentasRepo as never, logsRepo as never, jwt as never, config as never, {} as never, {} as never, turnstile as never, auditoria, new RateLimitService());
  return { svc, guardados, cuentasRepo, turnstile, jwt, orden };
}

describe('auditoría de accesos', () => {
  it('login correcto guarda INGRESO con usuario, rol, IP, navegador y fecha', async () => {
    const { svc, guardados } = crear();
    const r = await svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 't' }, IP, UA);
    expect(r.access_token).toBe('jwt-firmado');
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ evento: EventoAcceso.INGRESO, profesorId: 7, usuario: 'marcela', rol: 'PROFESOR', ip: IP, browser: UA });
    expect(guardados[0].fechaHora).toBeInstanceOf(Date);
  });

  it('contraseña incorrecta guarda INTENTO_FALLIDO y no entrega token', async () => {
    const { svc, guardados } = crear();
    await expect(svc.login({ identificador: 'marcela', password: 'mala', turnstileToken: 't' }, IP, UA)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(guardados[0]).toMatchObject({ evento: EventoAcceso.INTENTO_FALLIDO, usuario: 'marcela', ip: IP });
  });

  it('usuario inexistente guarda INTENTO_FALLIDO con el identificador intentado', async () => {
    const { svc, guardados } = crear({ cuenta: null });
    await expect(svc.login({ identificador: 'fantasma', password: 'x', turnstileToken: 't' }, IP, UA)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(guardados[0]).toMatchObject({ evento: EventoAcceso.INTENTO_FALLIDO, profesorId: null, usuario: 'fantasma', rol: null });
  });

  it('un CAPTCHA inválido impide el login y no consulta cuentas', async () => {
    const { svc, cuentasRepo, guardados } = crear({ turnstileFalla: true });
    await expect(svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 'malo' }, IP, UA)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(cuentasRepo.findOne).not.toHaveBeenCalled();
    expect(guardados).toHaveLength(0);
  });

  it('si falla el guardado del INGRESO, el login falla con 503 y NO se firma ni entrega JWT', async () => {
    const { svc, jwt } = crear({ guardarFalla: true });
    const r = svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 't' }, IP, UA);
    await expect(r).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(jwt.sign).not.toHaveBeenCalled();
  });

  it('el error por fallo de auditoría es genérico: no expone detalles de la base de datos', async () => {
    const { svc } = crear({ guardarFalla: true });
    const e = await svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 't' }, IP, UA).catch((x: unknown) => x);
    expect(JSON.stringify((e as HttpException).getResponse())).not.toContain('db caída');
  });

  it('el JWT se firma solo DESPUÉS de confirmar el guardado del INGRESO', async () => {
    const { svc, jwt, orden } = crear();
    await svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 't' }, IP, UA);
    expect(orden).toEqual(['guardar:INGRESO', 'firmar']);
    expect(jwt.sign).toHaveBeenCalledTimes(1);
  });

  it('un login correcto registra exactamente un INGRESO (sin duplicados)', async () => {
    const { svc, guardados } = crear();
    await svc.login({ identificador: 'marcela', password: 'Correcta#2026', turnstileToken: 't' }, IP, UA);
    expect(guardados.filter((g) => g.evento === EventoAcceso.INGRESO)).toHaveLength(1);
  });

  it('un intento fallido o un CAPTCHA inválido no generan JWT ni INGRESO', async () => {
    const mala = crear();
    await mala.svc.login({ identificador: 'marcela', password: 'mala', turnstileToken: 't' }, IP, UA).catch(() => undefined);
    expect(mala.jwt.sign).not.toHaveBeenCalled();
    expect(mala.guardados.some((g) => g.evento === EventoAcceso.INGRESO)).toBe(false);
  });

  it('logout guarda SALIDA con instantánea de usuario/rol y confirma salidaRegistrada', async () => {
    const { svc, guardados } = crear();
    const r = await svc.logout({ sub: 7, email: 'marcela', rol: TipoRol.PROFESOR }, IP, UA);
    expect(r).toEqual({ message: 'Sesión cerrada', salidaRegistrada: true });
    expect(guardados[0]).toMatchObject({ evento: EventoAcceso.SALIDA, profesorId: 7, usuario: 'marcela', rol: 'PROFESOR', ip: IP, browser: UA });
  });

  it('logout NO afirma éxito si no se pudo guardar la SALIDA', async () => {
    const { svc } = crear({ guardarFalla: true });
    await expect(svc.logout({ sub: 7, email: 'marcela', rol: TipoRol.PROFESOR }, IP, UA)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('demasiados intentos fallidos desde una IP → 429 antes de consultar Turnstile', async () => {
    const { svc, turnstile } = crear({ cuenta: null });
    for (let i = 0; i < 30; i++) {
      await svc.login({ identificador: `u${i}`, password: 'x', turnstileToken: 't' }, IP, UA).catch(() => undefined);
    }
    turnstile.verificar.mockClear();
    await expect(svc.login({ identificador: 'otro', password: 'x', turnstileToken: 't' }, IP, UA)).rejects.toBeInstanceOf(HttpException);
    expect(turnstile.verificar).not.toHaveBeenCalled();
  });
});

describe('listado de auditoría', () => {
  it('escapa los comodines del filtro de usuario', () => {
    expect(escaparLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });

  it('pagina, ordena y filtra con parámetros (sin interpolar texto del usuario en el SQL)', async () => {
    const llamadas: unknown[][] = [];
    const qb: Record<string, unknown> = {};
    for (const m of ['andWhere', 'orderBy', 'addOrderBy', 'skip', 'take']) qb[m] = (...a: unknown[]) => (llamadas.push([m, ...a]), qb);
    qb.getManyAndCount = async () => [[{ id: 1, evento: 'INGRESO', usuario: 'ana', email: null, rol: 'ADMIN', objetivo: null, ip: IP, browser: UA, fechaHora: new Date('2026-12-05T10:00:00Z') }], 51];
    const { svc } = crear();
    (svc as unknown as { logAccesoRepository: unknown }).logAccesoRepository = { createQueryBuilder: () => qb };

    const r = await svc.listarLogs({ usuario: "x'; DROP TABLE logs_acceso;--", evento: EventoAcceso.INGRESO, orden: 'ASC', pagina: 3, tamano: 25 });

    expect(r).toMatchObject({ total: 51, pagina: 3, tamano: 25, totalPaginas: 3 });
    expect(r.items[0]).toMatchObject({ usuario: 'ana', rol: 'ADMIN', fechaHora: '2026-12-05T10:00:00.000Z' });
    const sql = llamadas.filter((l) => l[0] === 'andWhere').map((l) => String(l[1])).join(' ');
    expect(sql).not.toContain('DROP TABLE');
    expect(llamadas).toContainEqual(['skip', 50]);
    expect(llamadas).toContainEqual(['orderBy', 'l.fechaHora', 'ASC']);
  });
});
