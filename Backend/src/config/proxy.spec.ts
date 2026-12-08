import { parseTrustProxy } from './proxy.js';

describe('parseTrustProxy', () => {
  it('por defecto: 1 salto en producción y ninguno en desarrollo', () => {
    expect(parseTrustProxy(undefined, true)).toBe(1);
    expect(parseTrustProxy('', false)).toBe(false);
  });
  it('acepta saltos numéricos y false/0', () => {
    expect(parseTrustProxy('2', true)).toBe(2);
    expect(parseTrustProxy('false', true)).toBe(false);
    expect(parseTrustProxy('0', true)).toBe(false);
  });
  it('rechaza "true" (confiaría en cabeceras manipulables) y rangos absurdos', () => {
    expect(() => parseTrustProxy('true', true)).toThrow();
    expect(() => parseTrustProxy('99', true)).toThrow();
  });
  it('acepta presets e IP/CIDR válidos y rechaza basura', () => {
    expect(parseTrustProxy('loopback, 10.0.0.0/8', true)).toBe('loopback,10.0.0.0/8');
    expect(() => parseTrustProxy('10.0.0.0/99', true)).toThrow();
    expect(() => parseTrustProxy('no-es-ip', true)).toThrow();
  });
});
