import { api } from './api';
import type {
  CuentaProfesor,
  EstadisticasGenerales,
  LogsFiltro,
  LogsPagina,
  ResultadoRestablecimiento,
} from '../types';

export interface NuevoProfesor {
  usuario: string;
}

export interface EdicionProfesor {
  nombre?: string;
  apellido?: string;
  activo?: boolean;
}

export const adminService = {
  async estadisticasGenerales(): Promise<EstadisticasGenerales> {
    const { data } = await api.get<EstadisticasGenerales>('/estadisticas/generales');
    return data;
  },

  async listarProfesores(): Promise<CuentaProfesor[]> {
    const { data } = await api.get<CuentaProfesor[]>('/profesores');
    return Array.isArray(data) ? data : [];
  },

  async crearProfesor(payload: NuevoProfesor): Promise<ResultadoRestablecimiento> {
    const { data } = await api.post<ResultadoRestablecimiento>('/profesores', payload);
    return data;
  },

  async actualizarProfesor(id: number, payload: EdicionProfesor): Promise<CuentaProfesor> {
    const { data } = await api.patch<CuentaProfesor>(`/profesores/${id}`, payload);
    return data;
  },

  async desbloquearProfesor(id: number): Promise<CuentaProfesor> {
    const { data } = await api.patch<CuentaProfesor>(`/profesores/${id}/desbloquear`);
    return data;
  },

  /** Baja lógica: la cuenta queda inactiva. */
  async desactivarProfesor(id: number): Promise<void> {
    await api.delete(`/profesores/${id}`);
  },

  async listarLogs(params: LogsFiltro = {}): Promise<LogsPagina> {
    const { data } = await api.get<LogsPagina>('/auth/logs-acceso', { params });
    return data;
  },

  /** Genera una contraseña temporal para un profesor sin solicitud previa. */
  async restablecerProfesor(id: number): Promise<ResultadoRestablecimiento> {
    const { data } = await api.post<ResultadoRestablecimiento>(`/recuperacion/profesores/${id}/restablecer`);
    return data;
  },
};
