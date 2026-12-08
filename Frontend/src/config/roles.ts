import type { Rol } from '../types';

/** Pantalla obligatoria tras un restablecimiento de contraseña por el administrador. */
export const RUTA_CAMBIO_PASSWORD = '/cambiar-password';

/** Dashboard (página de inicio) de cada rol. */
export const HOME_BY_ROL: Record<Rol, string> = {
  ADMIN: '/admin',
  PROFESOR: '/dashboard',
  ESTUDIANTE: '/consultas',
};

/**
 * Qué roles pueden entrar a cada ruta (por prefijo). Es la única fuente de verdad:
 * la usan <RoleRoute>, el menú lateral y la redirección posterior al login.
 * (La seguridad real la aplica el backend con @Roles; esto es solo UX.)
 */
export const ROUTE_ROLES: { prefix: string; roles: Rol[] }[] = [
  { prefix: '/admin', roles: ['ADMIN'] },
  { prefix: '/dashboard', roles: ['PROFESOR'] },
  { prefix: '/cursos', roles: ['PROFESOR', 'ADMIN'] },
  { prefix: '/estudiantes', roles: ['PROFESOR', 'ADMIN'] },
  { prefix: '/tests', roles: ['PROFESOR'] },
  { prefix: '/estadisticas', roles: ['PROFESOR', 'ADMIN'] },
  { prefix: '/consultas', roles: ['ESTUDIANTE'] },
];

export const ROL_LABEL: Record<Rol, string> = {
  ADMIN: 'Administrador',
  PROFESOR: 'Profesor',
  ESTUDIANTE: 'Estudiante',
};

export function esRol(valor: unknown): valor is Rol {
  return valor === 'ADMIN' || valor === 'PROFESOR' || valor === 'ESTUDIANTE';
}

/** ¿Puede este rol abrir esta ruta? Rutas no listadas (p. ej. /login) se consideran permitidas. */
export function puedeAcceder(rol: Rol, pathname: string): boolean {
  const regla = ROUTE_ROLES.find((r) => pathname === r.prefix || pathname.startsWith(r.prefix + '/'));
  return regla ? regla.roles.includes(rol) : true;
}
