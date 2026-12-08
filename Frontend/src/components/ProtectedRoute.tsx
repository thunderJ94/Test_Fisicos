import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_BY_ROL, RUTA_CAMBIO_PASSWORD } from '../config/roles';
import type { Rol } from '../types';

interface ProtectedRouteProps {
  /** Roles autorizados. Si se omite, basta con estar autenticado. */
  roles?: Rol[];
}

/**
 * Sin sesión → /login. Con sesión pero rol no autorizado → dashboard de SU rol.
 * El rol viene del JWT (ver AuthContext); el backend vuelve a validarlo en cada request.
 * Si la cuenta tiene una contraseña temporal, solo puede abrir /cambiar-password hasta cambiarla.
 */
export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (user.debeCambiarPassword && location.pathname !== RUTA_CAMBIO_PASSWORD) {
    return <Navigate to={RUTA_CAMBIO_PASSWORD} replace />;
  }
  if (roles && !roles.includes(user.rol)) {
    return <Navigate to={HOME_BY_ROL[user.rol]} replace />;
  }
  return <Outlet />;
}

/** Ruta índice "/": envía a cada rol a su dashboard. */
export function HomeRedirect() {
  const { user } = useAuth();
  if (user?.debeCambiarPassword) return <Navigate to={RUTA_CAMBIO_PASSWORD} replace />;
  return <Navigate to={user ? HOME_BY_ROL[user.rol] : '/login'} replace />;
}
