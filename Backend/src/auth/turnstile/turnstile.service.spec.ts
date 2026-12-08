import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { TURNSTILE_VERIFY_URL, TurnstileService } from './turnstile.service.js';

/** Claves de PRUEBA oficiales de Cloudflare (nunca son las de producción). */
const SECRET_PRUEBA_PASA = '1x0000000000000000000000000000000AA';
const SECRET_PRUEBA_FALLA = '2x0000000000000000000000000000000AA';

const crear = (env: Record<string, string | undefined>) =>
  new TurnstileService({ get: (k: string) => env[k] } as unknown as ConfigService);

const responder = (cuerpo: unknown, status = 200) =>
  vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => cuerpo });

describe('TurnstileService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('acepta un token válido y envía secret, response y remoteip a siteverify', async () => {
    const fetchMock = responder({ success: true, hostname: 'localhost', action: 'login' });
    vi.stubGlobal('fetch', fetchMock);
    const svc = crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA, TURNSTILE_EXPECTED_HOSTNAME: 'localhost' });

    await expect(svc.verificar('token-valido', '203.0.113.7')).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(TURNSTILE_VERIFY_URL);
    expect(init.method).toBe('POST');
    const cuerpo = init.body as URLSearchParams;
    expect(cuerpo.get('secret')).toBe(SECRET_PRUEBA_PASA);
    expect(cuerpo.get('response')).toBe('token-valido');
    expect(cuerpo.get('remoteip')).toBe('203.0.113.7');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('no envía remoteip si la IP no es válida', async () => {
    const fetchMock = responder({ success: true, action: 'login' });
    vi.stubGlobal('fetch', fetchMock);
    await crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t', 'unknown');
    expect((fetchMock.mock.calls[0][1].body as URLSearchParams).has('remoteip')).toBe(false);
  });

  it.each([undefined, '', '   '])('rechaza un token ausente (%j) sin llamar a Cloudflare', async (token) => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar(token)).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['inválido', 'invalid-input-response'],
    ['expirado o reutilizado', 'timeout-or-duplicate'],
  ])('rechaza un token %s', async (_n, codigo) => {
    vi.stubGlobal('fetch', responder({ success: false, 'error-codes': [codigo] }));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_FALLA }).verificar('t')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('niega el acceso de forma controlada si Cloudflare no responde (error de red)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('niega el acceso si se agota el tiempo de espera', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError')));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('niega el acceso si Cloudflare responde con HTTP 5xx', async () => {
    vi.stubGlobal('fetch', responder({}, 502));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('con Secret Key incorrecta devuelve un error controlado y no deja pasar', async () => {
    vi.stubGlobal('fetch', responder({ success: false, 'error-codes': ['invalid-input-secret'] }));
    await expect(crear({ TURNSTILE_SECRET_KEY: 'incorrecta' }).verificar('t')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it.each([undefined, '', '  '])('sin TURNSTILE_SECRET_KEY (%j) deniega siempre y no consulta a Cloudflare', async (secret) => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(crear({ TURNSTILE_SECRET_KEY: secret }).verificar('cualquiera')).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza un token emitido para otro hostname', async () => {
    vi.stubGlobal('fetch', responder({ success: true, hostname: 'otro.com', action: 'login' }));
    const svc = crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA, TURNSTILE_EXPECTED_HOSTNAME: 'paceia.edu' });
    await expect(svc.verificar('t')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no restringe el hostname si TURNSTILE_EXPECTED_HOSTNAME no está definido', async () => {
    vi.stubGlobal('fetch', responder({ success: true, hostname: 'cualquiera.com', action: 'login' }));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).resolves.toBeUndefined();
  });

  it('rechaza un token con una acción distinta de "login" o sin acción', async () => {
    vi.stubGlobal('fetch', responder({ success: true, hostname: 'localhost', action: 'registro' }));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).rejects.toBeInstanceOf(BadRequestException);
    vi.stubGlobal('fetch', responder({ success: true, hostname: 'localhost' }));
    await expect(crear({ TURNSTILE_SECRET_KEY: SECRET_PRUEBA_PASA }).verificar('t')).rejects.toBeInstanceOf(BadRequestException);
  });
});
