import { USUARIO_REGEX } from './crear-cuenta-estudiante.dto.js';

describe('USUARIO_REGEX (usuario de estudiante)', () => {
  it.each(['lucia.fernandez', 'juan_perez-2', 'ab12', 'x'.repeat(30)])('acepta %s', (u) => {
    expect(USUARIO_REGEX.test(u)).toBe(true);
  });

  it.each(['ab', 'a@b.com', 'Lucia', 'mi usuario', '.punto', 'x'.repeat(31)])('rechaza %s', (u) => {
    expect(USUARIO_REGEX.test(u)).toBe(false);
  });
});
