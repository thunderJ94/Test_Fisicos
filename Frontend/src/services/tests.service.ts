import { api } from './api';
import type { Participacion, RegistroPrueba, SalaTest, TipoPrueba, TipoTest } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Catálogo por defecto. El módulo tipo-test del backend aún devuelve texto
 * (sin datos); si en el futuro devuelve un arreglo se usará ese. Ajusta los
 * IDs a los que tengas registrados en la tabla tipos_test.
 */
export const TIPOS_TEST_DEFAULT: TipoTest[] = [
  {
    idTipoTest: 1,
    codigo: 'ROCKPORT',
    nombre: 'Test de Rockport',
    descripcion: 'Caminata de 1 milla (1 609 m). Registra tiempo y frecuencia cardíaca final.',
    unidadesMedida: 'min · ppm',
  },
  {
    idTipoTest: 2,
    codigo: 'COOPER',
    nombre: 'Test de Cooper',
    descripcion: 'Carrera de 12 minutos. Registra la distancia recorrida en metros.',
    unidadesMedida: 'm',
  },
];

function normalizarParticipacion(raw: any, salaId: number): Participacion {
  const vo2 = raw.vo2MaxCalculado;
  return {
    idParticipacion: raw.idParticipacion,
    salaId: Number(raw.salaId ?? salaId),
    estudianteId: raw.estudianteId ?? raw.estudiante?.idEstudiante,
    estudiante: raw.estudiante ?? null,
    tiempoSegundos: raw.tiempoSegundos ?? null,
    distanciaMetros: raw.distanciaMetros ?? null,
    frecuenciaCardiacaFinal: raw.frecuenciaCardiacaFinal ?? raw.frecuenciaCariacaFinal ?? null,
    vo2MaxCalculado: vo2 === null || vo2 === undefined || vo2 === '' ? null : Number(vo2),
    valoracion: raw.valoracion ?? null,
    completado: !!raw.completado,
    insigniasNuevas: Array.isArray(raw.insigniasNuevas) ? raw.insigniasNuevas : undefined,
  };
}

export const testsService = {
  async tipos(): Promise<TipoTest[]> {
    try {
      const { data } = await api.get<any>('/tipo-test');
      if (Array.isArray(data) && data.length > 0) {
        return data.map((t: any) => {
          const codigo: TipoPrueba = String(t.nombre).toLowerCase().includes('cooper') ? 'COOPER' : 'ROCKPORT';
          return {
            idTipoTest: t.idTipoTest,
            nombre: t.nombre,
            descripcion: t.descripcion,
            unidadesMedida: t.unidadesMedida,
            codigo,
          } as TipoTest;
        });
      }
    } catch {
      /* usa el catálogo por defecto */
    }
    return TIPOS_TEST_DEFAULT;
  },

  async listarSalas(cursoId: number): Promise<SalaTest[]> {
    const { data } = await api.get<SalaTest[]>(`/sala-test/curso/${cursoId}`);
    return Array.isArray(data) ? data : [];
  },

  async obtenerSala(idSala: number): Promise<SalaTest> {
    const { data } = await api.get<SalaTest>(`/sala-test/${idSala}`);
    return data;
  },

  async crearSala(payload: { titulo: string; cursoId: number; tipoTestId: number }): Promise<SalaTest> {
    const { data } = await api.post<SalaTest>('/sala-test', payload);
    return data;
  },

  async cerrarSala(idSala: number): Promise<void> {
    await api.patch(`/sala-test/${idSala}/cerrar`);
  },

  /**
   * Endpoint esperado: GET /participaciones-test/sala/:salaId
   * (ver README: el backend aún no expone rutas en ParticipacionesTestController).
   */
  async participacionesDeSala(salaId: number): Promise<Participacion[]> {
    try {
      const { data } = await api.get<any[]>(`/participaciones-test/sala/${salaId}`);
      return Array.isArray(data) ? data.map((p) => normalizarParticipacion(p, salaId)) : [];
    } catch {
      return [];
    }
  },

  /**
   * Endpoint esperado: POST /participaciones-test
   * El backend calcula VO2 máx y la valoración cualitativa y la devuelve en la respuesta.
   */
  async registrar(payload: RegistroPrueba): Promise<Participacion> {
    const { data } = await api.post<any>('/participaciones-test', payload);
    return normalizarParticipacion({ ...data, estudianteId: payload.estudianteId }, payload.salaId);
  },
};
