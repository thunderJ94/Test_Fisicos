import { api } from './api';
import type { EstadoCuentaEstudiante, Estudiante, EstudianteForm, Genero, Insignia } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** PostgreSQL devuelve los DECIMAL como string: normalizamos tipos. */
export function normalizarEstudiante(raw: any): Estudiante {
  return {
    idEstudiante: Number(raw.idEstudiante),
    cursoId: Number(raw.cursoId),
    nombre: raw.nombre ?? '',
    apellidos: raw.apellidos ?? raw.apellido ?? '',
    fechaNacimiento: String(raw.fechaNacimiento ?? '').slice(0, 10),
    genero: String(raw.genero ?? 'M').toUpperCase() as Genero,
    pesoKg: Number(raw.pesoKg ?? raw.peso ?? 0),
    estatura: Number(raw.estatura ?? 0),
    activo: raw.activo !== false,
    observacionesMedicas: raw.observacionesMedicas ?? null,
    alergias: raw.alergias ?? null,
    restriccionesFisicas: raw.restriccionesFisicas ?? null,
  };
}

/** Payload exacto del DTO del backend (forbidNonWhitelisted: no se pueden enviar campos extra). */
function aPayload(form: EstudianteForm) {
  return {
    nombre: form.nombre.trim(),
    apellidos: form.apellidos.trim(),
    fechaNacimiento: form.fechaNacimiento,
    genero: form.genero,
    pesoKg: form.pesoKg,
    estatura: form.estatura,
    observacionesMedicas: form.observacionesMedicas.trim(),
    alergias: form.alergias.trim(),
    restriccionesFisicas: form.restriccionesFisicas.trim(),
  };
}

export const estudiantesService = {
  async listarPorCurso(cursoId: number): Promise<Estudiante[]> {
    const { data } = await api.get<any[]>(`/estudiantes/curso/${cursoId}`);
    return Array.isArray(data) ? data.map(normalizarEstudiante) : [];
  },

  async crear(cursoId: number, form: EstudianteForm): Promise<Estudiante> {
    const { data } = await api.post('/estudiantes', { ...aPayload(form), cursoId });
    return normalizarEstudiante(data);
  },

  async actualizar(idEstudiante: number, form: EstudianteForm): Promise<Estudiante> {
    const { data } = await api.patch(`/estudiantes/${idEstudiante}`, aPayload(form));
    return normalizarEstudiante(data);
  },

  /** Eliminación lógica: el backend marca activo = false. */
  async eliminar(idEstudiante: number): Promise<void> {
    await api.delete(`/estudiantes/${idEstudiante}`);
  },

  async insignias(idEstudiante: number): Promise<Insignia[]> {
    const { data } = await api.get<Insignia[]>(`/insignias/estudiante/${idEstudiante}`);
    return Array.isArray(data) ? data : [];
  },

  /** El profesor crea el usuario y la contraseña (rol ESTUDIANTE) de un estudiante de su curso. Sin correo. */
  async crearCuenta(estudianteId: number, usuario: string, password: string): Promise<void> {
    await api.post('/auth/cuenta-estudiante', { estudianteId, usuario, password });
  },

  /** ¿Ya tiene usuario? Nunca devuelve contraseñas. */
  async estadoCuenta(estudianteId: number): Promise<EstadoCuentaEstudiante> {
    const { data } = await api.get<EstadoCuentaEstudiante>(`/auth/cuenta-estudiante/${estudianteId}`);
    return data;
  },

  /** El profesor responsable fija una nueva contraseña; la anterior deja de funcionar. */
  async restablecerPassword(estudianteId: number, password: string): Promise<void> {
    await api.patch(`/auth/cuenta-estudiante/${estudianteId}/password`, { password });
  },

  /** Usuarios existentes de un curso, para marcar en la tabla quién ya tiene acceso. */
  async cuentasDeCurso(cursoId: number): Promise<{ estudianteId: number; usuario: string | null }[]> {
    const { data } = await api.get<{ estudianteId: number; usuario: string | null }[]>(`/auth/cuentas-estudiantes/curso/${cursoId}`);
    return Array.isArray(data) ? data : [];
  },
};
