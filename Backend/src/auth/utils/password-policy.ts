/**
 * Política de contraseñas. DEBE mantenerse igual a frontend/src/utils/password.ts
 * para que el medidor visual y la validación del servidor coincidan.
 *
 * Criterios (1 punto c/u): ≥8 caracteres, minúscula, mayúscula, número, símbolo, ≥12 caracteres.
 *   0-3 puntos → DEBIL · 4-5 → INTERMEDIO · 6 → FUERTE
 * Reglas duras para registrarse: ≥8 caracteres, minúscula, mayúscula, número, nivel ≥ INTERMEDIO,
 * no ser una contraseña común y no contener el correo/nombre del usuario.
 */
export type NivelPassword = 'DEBIL' | 'INTERMEDIO' | 'FUERTE';

export interface ResultadoPassword {
  puntos: number;
  nivel: NivelPassword;
  errores: string[];
}

const COMUNES = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwertyui',
  'qwerty123', 'abc12345', 'iloveyou', 'admin123', 'administrador', 'contrasena', 'contraseña',
  'contrasena1', 'letmein1', 'welcome1', 'colegio123', 'profesor123', 'estudiante123',
  'abcd1234', '11111111', '00000000', 'test1234', 'educacionfisica',
]);

export interface ContextoPassword {
  email?: string;
  nombre?: string;
  apellido?: string;
}

const normalizar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function evaluarPassword(password: string, ctx: ContextoPassword = {}): ResultadoPassword {
  const errores: string[] = [];

  const largo8 = password.length >= 8;
  const minuscula = /[a-z]/.test(password);
  const mayuscula = /[A-Z]/.test(password);
  const numero = /\d/.test(password);
  const simbolo = /[^A-Za-z0-9]/.test(password);
  const largo12 = password.length >= 12;

  if (!largo8) errores.push('La contraseña debe tener al menos 8 caracteres.');
  if (!minuscula) errores.push('La contraseña debe incluir al menos una letra minúscula.');
  if (!mayuscula) errores.push('La contraseña debe incluir al menos una letra mayúscula.');
  if (!numero) errores.push('La contraseña debe incluir al menos un número.');

  let puntos = [largo8, minuscula, mayuscula, numero, simbolo, largo12].filter(Boolean).length;

  const plana = normalizar(password);
  let penalizada = false;

  if (COMUNES.has(plana)) {
    errores.push('La contraseña es demasiado común.');
    penalizada = true;
  }
  if (/^(.)\1+$/.test(password)) {
    errores.push('La contraseña no puede repetir un mismo carácter.');
    penalizada = true;
  }

  const secretos = [
    ctx.email?.split('@')[0],
    ctx.nombre,
    ctx.apellido,
  ]
    .filter((s): s is string => !!s && s.trim().length >= 4)
    .map(normalizar);
  if (secretos.some((s) => plana.includes(s))) {
    errores.push('La contraseña no puede contener tu nombre, apellido o correo.');
    penalizada = true;
  }

  if (penalizada) puntos = Math.min(puntos, 3);

  const nivel: NivelPassword = puntos >= 6 ? 'FUERTE' : puntos >= 4 ? 'INTERMEDIO' : 'DEBIL';

  return { puntos, nivel, errores };
}
