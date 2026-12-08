import { construirOpcionesCors, construirOrigenesPermitidos } from './cors.js';

const decidir = (permitidos: string[], origen?: string) => {
  let resultado: boolean | undefined;
  construirOpcionesCors(permitidos).origin(origen, (_e, ok) => (resultado = ok));
  return resultado;
};

describe('CORS', () => {
  it('normaliza FRONTEND_URL y CORS_ORIGINS a orígenes exactos', () => {
    const o = construirOrigenesPermitidos({ FRONTEND_URL: 'https://app.vercel.app/', CORS_ORIGINS: 'https://www.colegio.edu, https://app.vercel.app' }, true);
    expect(o).toEqual(['https://app.vercel.app', 'https://www.colegio.edu']);
  });
  it('en producción no añade localhost ni admite http ni comodines', () => {
    expect(construirOrigenesPermitidos({ FRONTEND_URL: 'https://app.vercel.app' }, true)).not.toContain('http://localhost:5173');
    expect(() => construirOrigenesPermitidos({ FRONTEND_URL: 'http://app.vercel.app' }, true)).toThrow();
    expect(() => construirOrigenesPermitidos({ CORS_ORIGINS: 'https://*.vercel.app' }, true)).toThrow();
  });
  it('en desarrollo incluye los orígenes locales de Vite', () => {
    expect(construirOrigenesPermitidos({}, false)).toContain('http://localhost:5173');
  });
  it('autoriza solo los orígenes de la lista; rechaza el resto', () => {
    const lista = ['https://app.vercel.app'];
    expect(decidir(lista, 'https://app.vercel.app')).toBe(true);
    expect(decidir(lista, 'https://evil.example')).toBe(false);
    expect(decidir(lista, 'https://app.vercel.app.evil.example')).toBe(false);
    expect(decidir(lista, undefined)).toBe(true);
  });
});
