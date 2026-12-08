import axios, { AxiosError } from 'axios';
import { storage, TOKEN_KEY, USER_KEY } from '../utils/storage';

/**
 * URL base de la API (VITE_API_URL). En desarrollo cae a localhost; en producción NO hay valor por defecto:
 * si falta, las peticiones fallan con un mensaje claro en lugar de apuntar a localhost.
 */
const API_URL_CONFIGURADA = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
export const API_URL: string = API_URL_CONFIGURADA || (import.meta.env.DEV ? 'http://localhost:3000/api' : '');
const MSG_SIN_API = 'La aplicación no tiene configurada la URL de la API (VITE_API_URL). Contacta al administrador.';

/** Evento que se dispara cuando el backend responde 401 en una ruta protegida. */
export const AUTH_EXPIRED_EVENT = 'auth:expired';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

const esRutaPublica = (url?: string) => !!url && /\/auth\/(login|register|recuperar-password)/.test(url);
/** El cierre de sesión gestiona sus propios errores 401 (ver AuthContext.logout). */
const esLogout = (url?: string) => !!url && /\/auth\/logout/.test(url);

api.interceptors.request.use((config) => {
  if (!API_URL) return Promise.reject(new Error(MSG_SIN_API));
  const token = storage.get(TOKEN_KEY);
  if (token && !esRutaPublica(config.url)) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && !esRutaPublica(error.config?.url) && !esLogout(error.config?.url)) {
      storage.remove(TOKEN_KEY);
      storage.remove(USER_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Extrae un mensaje legible de cualquier error (Nest devuelve message: string | string[]). */
export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
    }
    const data = error.response.data as { message?: string | string[] } | undefined;
    const msg = data?.message;
    if (Array.isArray(msg)) return msg.join(' · ');
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (error.response.status >= 500) return 'Error interno del servidor. Inténtalo nuevamente.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Cuando responseType es 'blob', el JSON de error llega como Blob: lo leemos. */
export async function getBlobErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const json = JSON.parse(text) as { message?: string | string[] };
      if (Array.isArray(json.message)) return json.message.join(' · ');
      if (json.message) return json.message;
    } catch {
      /* no era JSON */
    }
    return fallback;
  }
  return getErrorMessage(error, fallback);
}
