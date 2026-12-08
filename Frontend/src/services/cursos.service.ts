import { api } from './api';
import type { Curso, Rol } from '../types';

export interface CursoPayload {
  nombre: string;
  gestion: string;
}

export const cursosService = {
  /** PROFESOR: sus cursos. ADMIN: todos los cursos del sistema. */
  async listar(profesorId: number, rol: Rol = 'PROFESOR'): Promise<Curso[]> {
    const url = rol === 'ADMIN' ? '/cursos' : `/cursos/profesor/${profesorId}`;
    const { data } = await api.get<Curso[]>(url);
    return Array.isArray(data) ? data : [];
  },

  async crear(payload: CursoPayload & { profesorId?: number }): Promise<Curso> {
    const { data } = await api.post<Curso>('/cursos', payload);
    return data;
  },

  async actualizar(idCurso: number, payload: CursoPayload): Promise<Curso> {
    const { data } = await api.patch<Curso>(`/cursos/${idCurso}`, payload);
    return data;
  },

  /** Eliminación lógica: el backend marca activo = false. */
  async eliminar(idCurso: number): Promise<void> {
    await api.delete(`/cursos/${idCurso}`);
  },
};
