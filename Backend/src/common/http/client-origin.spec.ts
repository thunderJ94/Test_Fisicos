import { normalizarIp, obtenerOrigen } from './client-origin.js';

describe('obtenerOrigen', () => {
  it('usa req.ip (ya resuelto por trust proxy) y nunca lee X-Forwarded-For', () => {
    const r = obtenerOrigen({ ip: '203.0.113.7', headers: { 'x-forwarded-for': '1.2.3.4', 'user-agent': 'Mozilla/5.0' } });
    expect(r).toEqual({ ip: '203.0.113.7', browser: 'Mozilla/5.0' });
  });
  it('normaliza IPv4 mapeada en IPv6 y descarta valores que no son IP', () => {
    expect(normalizarIp('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(normalizarIp('no-es-ip')).toBeNull();
    expect(obtenerOrigen({ ip: 'basura', socket: { remoteAddress: '10.0.0.1' }, headers: {} }).ip).toBe('10.0.0.1');
    expect(obtenerOrigen({ headers: {} })).toEqual({ ip: 'unknown', browser: 'unknown' });
  });
  it('acota el tamaño del User-Agent', () => {
    expect(obtenerOrigen({ ip: '1.1.1.1', headers: { 'user-agent': 'a'.repeat(5000) } }).browser.length).toBe(512);
  });
});
