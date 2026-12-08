import { api } from './api';
import type { CambioPasswordPayload, LoginResponse, UsuarioSesion } from '../types';

export const authService = {
  /** `identificador`: nombre de usuario (todos los roles). `turnstileToken`: token del widget de Cloudflare Turnstile. */
  async login(identificador: string, password: string, turnstileToken: string): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', { identificador, password, turnstileToken });
    return data;
  },

  /** Cambia la contraseña propia. Devuelve un token nuevo (los anteriores quedan invalidados). */
  async cambiarPassword(payload: CambioPasswordPayload): Promise<{ message: string; access_token: string; usuario: UsuarioSesion }> {
    const { data } = await api.post<{ message: string; access_token: string; usuario: UsuarioSesion }>(
      '/auth/cambiar-password',
      payload,
    );
    return data;
  },

  /**
   * Registra la salida (evento SALIDA) en el servidor. El token sigue en el almacenamiento mientras dura la petición
   * (lo adjunta el interceptor). Resuelve solo si el servidor confirma `salidaRegistrada: true`.
   */
  async logout(): Promise<boolean> {
    const { data } = await api.post<{ salidaRegistrada?: boolean }>('/auth/logout', null, { timeout: 8000 });
    return data?.salidaRegistrada === true;
  },
};
