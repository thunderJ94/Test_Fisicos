/**
 * Evaluación de contraseñas. DEBE mantenerse igual a Backend/src/auth/utils/password-policy.ts
 * para que el medidor y la validación del servidor coincidan.
 *
 * 6 criterios (1 punto c/u): ≥8 caracteres, minúscula, mayúscula, número, símbolo, ≥12 caracteres.
 *   0-3 → Débil · 4-5 → Intermedio · 6 → Fuerte
 * Para registrarse: ≥8, minúscula, mayúscula, número, nivel ≥ Intermedio y sin datos personales.
 */
export type NivelPassword = 'DEBIL' | 'INTERMEDIO' | 'FUERTE';

export interface Criterio {
  id: string;
  label: string;
  cumple: boolean;
  /** Requisito obligatorio para poder registrarse */
  obligatorio: boolean;
}

export interface EvaluacionPassword {
  puntos: number;
  nivel: NivelPassword;
  criterios: Criterio[];
  /** Problemas que impiden registrarse (vacío = contraseña aceptada) */
  errores: string[];
}

const COMUNES = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwertyui',
  'qwerty123', 'abc12345', 'iloveyou', 'admin123', 'administrador', 'contrasena', 'contraseña',
  'contrasena1', 'letmein1', 'welcome1', 'colegio123', 'profesor123', 'estudiante123',
  'abcd1234', '11111111', '00000000', 'test1234', 'educacionfisica',
]);

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export interface ContextoPassword {
  email?: string;
  nombre?: string;
  apellido?: string;
}

export function evaluarPassword(password: string, ctx: ContextoPassword = {}): EvaluacionPassword {
  const largo8 = password.length >= 8;
  const minuscula = /[a-z]/.test(password);
  const mayuscula = /[A-Z]/.test(password);
  const numero = /\d/.test(password);
  const simbolo = /[^A-Za-z0-9]/.test(password);
  const largo12 = password.length >= 12;

  const criterios: Criterio[] = [
    { id: 'largo8', label: 'Al menos 8 caracteres', cumple: largo8, obligatorio: true },
    { id: 'minuscula', label: 'Una letra minúscula', cumple: minuscula, obligatorio: true },
    { id: 'mayuscula', label: 'Una letra mayúscula', cumple: mayuscula, obligatorio: true },
    { id: 'numero', label: 'Un número', cumple: numero, obligatorio: true },
    { id: 'simbolo', label: 'Un símbolo (!@#$…)', cumple: simbolo, obligatorio: false },
    { id: 'largo12', label: '12 caracteres o más', cumple: largo12, obligatorio: false },
  ];

  const errores: string[] = [];
  criterios.filter((c) => c.obligatorio && !c.cumple).forEach((c) => errores.push(c.label));

  let puntos = criterios.filter((c) => c.cumple).length;
  const plana = normalizar(password);
  let penalizada = false;

  if (password && COMUNES.has(plana)) {
    errores.push('No puede ser una contraseña común');
    penalizada = true;
  }
  if (password && /^(.)\1+$/.test(password)) {
    errores.push('No puede repetir un mismo carácter');
    penalizada = true;
  }
  const secretos = [ctx.email?.split('@')[0], ctx.nombre, ctx.apellido]
    .filter((s): s is string => !!s && s.trim().length >= 4)
    .map(normalizar);
  if (password && secretos.some((s) => plana.includes(s))) {
    errores.push('No puede contener tu nombre, apellido o correo');
    penalizada = true;
  }

  if (penalizada) puntos = Math.min(puntos, 3);
  const nivel: NivelPassword = puntos >= 6 ? 'FUERTE' : puntos >= 4 ? 'INTERMEDIO' : 'DEBIL';

  return { puntos, nivel, criterios, errores };
}

export const NIVEL_META: Record<
  NivelPassword,
  { label: string; emoji: string; barra: string; texto: string; segmentos: number }
> = {
  DEBIL: { label: 'Débil', emoji: '🔴', barra: 'bg-rose-500', texto: 'text-rose-600', segmentos: 1 },
  INTERMEDIO: { label: 'Intermedio', emoji: '🟡', barra: 'bg-amber-400', texto: 'text-amber-600', segmentos: 2 },
  FUERTE: { label: 'Fuerte', emoji: '🟢', barra: 'bg-emerald-500', texto: 'text-emerald-600', segmentos: 3 },
};
