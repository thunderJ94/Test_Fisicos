import { api, getBlobErrorMessage } from './api';
import type { Participacion, ResumenCurso } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const estadisticasService = {
  /** GET /api/estadisticas/curso/:salaId */
  async resumen(salaId: number): Promise<ResumenCurso> {
    const { data } = await api.get<any>(`/estadisticas/curso/${salaId}`);
    const detalles: Participacion[] = Array.isArray(data?.detalles)
      ? data.detalles.map((p: any) => ({
          idParticipacion: p.idParticipacion,
          salaId: Number(p.salaId ?? salaId),
          estudianteId: p.estudianteId ?? p.estudiante?.idEstudiante,
          estudiante: p.estudiante ?? null,
          tiempoSegundos: p.tiempoSegundos ?? null,
          distanciaMetros: p.distanciaMetros ?? null,
          frecuenciaCardiacaFinal: p.frecuenciaCardiacaFinal ?? p.frecuenciaCariacaFinal ?? null,
          vo2MaxCalculado:
            p.vo2MaxCalculado === null || p.vo2MaxCalculado === undefined || p.vo2MaxCalculado === ''
              ? null
              : Number(p.vo2MaxCalculado),
          valoracion: p.valoracion ?? null,
          completado: !!p.completado,
        }))
      : [];

    return {
      totalEvaluados: Number(data?.totalEvaluados ?? 0),
      promedioVo2Max: Number(data?.promedioVo2Max ?? 0),
      distribucionValoracion: (data?.distribucionValoracion ?? data?.valoracion ?? {}) as Record<string, number>,
      detalles,
    };
  },

  /**
   * GET /api/estadisticas/curso/:salaId/pdf  → respuesta binaria (Blob).
   * Devuelve el blob y el nombre sugerido (Content-Disposition si existe).
   */
  async descargarPdf(salaId: number): Promise<{ blob: Blob; nombre: string }> {
    try {
      const response = await api.get<Blob>(`/estadisticas/curso/${salaId}/pdf`, {
        responseType: 'blob',
        timeout: 60000,
      });
      const disposition = String(response.headers['content-disposition'] ?? '');
      const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
      const nombre = match ? decodeURIComponent(match[1]) : `reporte-sala-${salaId}.pdf`;
      const blob = new Blob([response.data], { type: 'application/pdf' });
      return { blob, nombre };
    } catch (error) {
      throw new Error(await getBlobErrorMessage(error, 'No se pudo generar el reporte en PDF.'));
    }
  },
};
