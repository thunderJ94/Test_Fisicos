import { securityHeaders } from './security-headers.js';

const ejecutar = (path: string, production: boolean) => {
  const cab: Record<string, string> = {};
  let siguiente = false;
  securityHeaders({ production })(
    { path } as never,
    { setHeader: (k: string, v: string) => (cab[k] = v), removeHeader: () => undefined } as never,
    () => (siguiente = true),
  );
  return { cab, siguiente };
};

describe('securityHeaders', () => {
  it('aplica las cabeceras de seguridad y continúa', () => {
    const { cab, siguiente } = ejecutar('/api/auth/login', true);
    expect(siguiente).toBe(true);
    expect(cab['X-Content-Type-Options']).toBe('nosniff');
    expect(cab['Referrer-Policy']).toBe('no-referrer');
    expect(cab['Content-Security-Policy']).toContain("default-src 'none'");
    expect(cab['Strict-Transport-Security']).toContain('max-age=31536000');
    expect(cab['X-Frame-Options']).toBe('DENY');
  });
  it('HSTS solo en producción', () => {
    expect(ejecutar('/api/x', false).cab['Strict-Transport-Security']).toBeUndefined();
  });
  it('las páginas de documentación usan una CSP más laxa que la API', () => {
    expect(ejecutar('/reference', true).cab['Content-Security-Policy']).toContain('cdn.jsdelivr.net');
    expect(ejecutar('/docs', true).cab['Content-Security-Policy']).not.toContain("default-src 'none'");
  });
});
