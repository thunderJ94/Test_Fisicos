import type { TipoRol } from '../../rol/entities/rol.entity.js';

/** Contenido del JWT. `request.user` tiene exactamente esta forma. */
export interface JwtPayload {
  /** id de la cuenta (tabla profesores) */
  sub: number;
  /** Nombre de usuario de acceso para todos los roles (se conserva el claim `email` por compatibilidad interna). */
  email: string;
  rol: TipoRol;
  /** Solo para rol ESTUDIANTE: id del estudiante vinculado a la cuenta. */
  estudianteId?: number | null;
  /** Versión de la contraseña: si no coincide con la de la BD el token deja de valer. */
  tv?: number;
  /** true = el usuario debe cambiar su contraseña antes de usar el sistema (el backend lo vuelve a verificar en BD). */
  cpw?: boolean;
  iat?: number;
  exp?: number;
}
