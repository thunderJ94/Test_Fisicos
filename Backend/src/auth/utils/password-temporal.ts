import { randomInt } from 'node:crypto';
import { evaluarPassword, type ContextoPassword } from './password-policy.js';

const MINUS = 'abcdefghijkmnopqrstuvwxyz';
const MAYUS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITOS = '23456789';
const SIMBOLOS = '#$%&*+-=?@';
const TODOS = MINUS + MAYUS + DIGITOS + SIMBOLOS;

const elegir = (alfabeto: string) => alfabeto[randomInt(alfabeto.length)];

/**
 * Contraseña temporal aleatoria (CSPRNG): 14 caracteres con minúscula, mayúscula, número y símbolo,
 * sin caracteres ambiguos (0/O, 1/l/I) para poder dictarla. Se regenera hasta cumplir la política
 * del proyecto (nivel FUERTE y sin datos personales).
 */
export function generarPasswordTemporal(ctx: ContextoPassword = {}, largo = 14): string {
  for (let intento = 0; intento < 50; intento++) {
    const chars = [elegir(MINUS), elegir(MAYUS), elegir(DIGITOS), elegir(SIMBOLOS)];
    while (chars.length < largo) chars.push(elegir(TODOS));
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const candidata = chars.join('');
    const r = evaluarPassword(candidata, ctx);
    if (r.errores.length === 0 && r.nivel === 'FUERTE') return candidata;
  }
  throw new Error('No se pudo generar una contraseña temporal que cumpla la política');
}
