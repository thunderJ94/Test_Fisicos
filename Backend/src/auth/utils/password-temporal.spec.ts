import { generarPasswordTemporal } from './password-temporal.js';
import { evaluarPassword } from './password-policy.js';

describe('generarPasswordTemporal', () => {
  const ctx = { email: 'marcela.quispe@colegio.edu', nombre: 'Marcela', apellido: 'Quispe Vargas' };

  it('genera contraseñas de 14 caracteres que cumplen la política con nivel FUERTE', () => {
    for (let i = 0; i < 500; i++) {
      const p = generarPasswordTemporal(ctx);
      const r = evaluarPassword(p, ctx);
      expect(p).toHaveLength(14);
      expect(r.errores).toEqual([]);
      expect(r.nivel).toBe('FUERTE');
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/\d/);
      expect(p).toMatch(/[^A-Za-z0-9]/);
    }
  });

  it('no usa caracteres ambiguos (0, O, 1, l, I)', () => {
    for (let i = 0; i < 500; i++) expect(generarPasswordTemporal(ctx)).not.toMatch(/[0O1lI]/);
  });

  it('no repite contraseñas (aleatoriedad criptográfica)', () => {
    const vistas = new Set(Array.from({ length: 1000 }, () => generarPasswordTemporal(ctx)));
    expect(vistas.size).toBe(1000);
  });
});
