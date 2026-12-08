import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService } from '../services/auth.service';
import { AUTH_EXPIRED_EVENT } from '../services/api';
import { storage, TOKEN_KEY, USER_KEY } from '../utils/storage';
import { decodeJwt, isTokenExpired } from '../utils/jwt';
import { esRol } from '../config/roles';
import { useToast } from './ToastContext';
import type { Usuario } from '../types';

interface AuthContextValue {
  user: Usuario | null;
  isAuthenticated: boolean;
  /** Inicia sesión con nombre de usuario y devuelve el usuario (con su rol) para redirigirlo. */
  login: (identificador: string, password: string, turnstileToken: string) => Promise<Usuario>;
  /** Guarda el token nuevo que devuelve el backend tras cambiar la contraseña y actualiza la sesión. */
  aplicarSesion: (accessToken: string, nombre?: string) => Usuario;
  /**
   * Cierra la sesión: primero espera a que el servidor registre la SALIDA y solo después limpia la sesión local.
   * Si no se pudo confirmar el registro (sesión expirada, sin conexión, error), igualmente cierra la sesión en este
   * dispositivo pero NO afirma que la salida quedó registrada. Devuelve true solo si el servidor la confirmó.
   */
  logout: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function limpiar() {
  storage.remove(TOKEN_KEY);
  storage.remove(USER_KEY);
}

/**
 * Reconstruye la sesión desde el JWT. Id, correo y ROL salen del token (fuente de verdad);
 * de localStorage solo se toma el nombre para mostrar.
 */
function cargarSesion(): Usuario | null {
  const token = storage.get(TOKEN_KEY);
  if (!token || isTokenExpired(token)) {
    limpiar();
    return null;
  }
  const payload = decodeJwt(token);
  if (!payload?.sub || !esRol(payload.rol)) {
    limpiar();
    return null;
  }
  let nombre = payload.email;
  try {
    const guardado = JSON.parse(storage.get(USER_KEY) ?? 'null') as { nombre?: string } | null;
    if (guardado?.nombre) nombre = guardado.nombre;
  } catch {
    /* se usa el correo como nombre */
  }
  return {
    id: Number(payload.sub),
    nombre,
    email: payload.email,
    rol: payload.rol,
    estudianteId: payload.estudianteId ?? null,
    debeCambiarPassword: payload.cpw === true,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(() => cargarSesion());
  const toast = useToast();

  const logout = useCallback(async (): Promise<boolean> => {
    const token = storage.get(TOKEN_KEY);
    let registrada = false;
    let aviso: string | null = null;

    if (!token || isTokenExpired(token)) {
      aviso = 'Tu sesión ya había expirado: se cerró en este dispositivo, pero no se pudo registrar la salida.';
    } else {
      try {
        registrada = await authService.logout();
        if (!registrada) aviso = 'Sesión cerrada, pero el servidor no confirmó el registro de la salida.';
      } catch (e) {
        const status = (e as { response?: { status?: number } }).response?.status;
        aviso =
          status === 401
            ? 'Tu sesión ya no era válida: se cerró en este dispositivo, pero no se pudo registrar la salida.'
            : 'Sesión cerrada en este dispositivo, pero no se pudo registrar la salida (sin conexión con el servidor).';
      }
    }

    limpiar();
    setUser(null);
    if (aviso) toast.info(aviso);
    return registrada;
  }, [toast]);

  const aplicarSesion = useCallback((accessToken: string, nombre?: string) => {
    storage.set(TOKEN_KEY, accessToken);
    if (nombre) storage.set(USER_KEY, JSON.stringify({ nombre }));
    const usuario = cargarSesion();
    if (!usuario) {
      limpiar();
      setUser(null);
      throw new Error('El servidor devolvió un token inválido o sin rol.');
    }
    setUser(usuario);
    return usuario;
  }, []);

  const login = useCallback(
    async (identificador: string, password: string, turnstileToken: string) => {
      const res = await authService.login(identificador.trim(), password, turnstileToken);
      return aplicarSesion(res.access_token, (res.usuario ?? res.profesor).nombre);
    },
    [aplicarSesion],
  );

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, aplicarSesion, logout }),
    [user, login, aplicarSesion, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
