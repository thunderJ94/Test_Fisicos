import { evaluarPassword } from './password-policy.js';

/** Valores de ejemplo de .env.example que nunca deben usarse como credencial real. */
const PLACEHOLDER = /^(CAMBIAR|PEGA|TU_|CHANGE|REPLACE|EJEMPLO|DEFINE)/i;

/** Clave del bloqueo consultivo de PostgreSQL que serializa la creación del ADMIN inicial entre instancias. */
export const LOCK_ADMIN_INICIAL = 7_431_902_001;

/** Normaliza ADMIN_USER igual que el login (minúsculas y sin espacios en los extremos). */
export const normalizarUsuarioAdmin = (valor: string | undefined): string | undefined => {
  const v = valor?.trim().toLowerCase();
  return v ? v : undefined;
};

/** Formato del usuario: 3-150 caracteres, sin espacios (150 es el máximo que acepta el login). */
export function validarUsuarioAdmin(usuario: string): string[] {
  return /^\S{3,150}$/.test(usuario) ? [] : ['ADMIN_USER debe tener entre 3 y 150 caracteres y no puede contener espacios.'];
}

/**
 * Comprueba la contraseña del ADMIN inicial con la política de seguridad existente (la misma de las demás cuentas)
 * y rechaza los valores de ejemplo. Los mensajes nunca incluyen la contraseña.
 */
export function validarPasswordAdmin(password: string, usuario: string): string[] {
  const errores: string[] = [];
  if (PLACEHOLDER.test(password.trim())) {
    errores.push('ADMIN_PASSWORD conserva el valor de ejemplo: define una contraseña propia.');
  }
  errores.push(...evaluarPassword(password, { email: usuario }).errores);
  return errores;
}
