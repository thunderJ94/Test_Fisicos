import { api, getBlobErrorMessage } from './api';
import type { MisCalificaciones } from '../types';

export const consultasService = {
  async misCalificaciones(): Promise<MisCalificaciones> {
    const { data } = await api.get<MisCalificaciones>('/consultas/mis-calificaciones');
    return data;
  },

  /** GET /api/consultas/mi-reporte-pdf → Blob + nombre sugerido (Content-Disposition). */
  async descargarMiPdf(): Promise<{ blob: Blob; nombre: string }> {
    try {
      const response = await api.get<Blob>('/consultas/mi-reporte-pdf', { responseType: 'blob' });
      const disposition = (response.headers['content-disposition'] as string | undefined) ?? '';
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      return {
        blob: new Blob([response.data], { type: 'application/pdf' }),
        nombre: match ? decodeURIComponent(match[1]) : 'mi-reporte.pdf',
      };
    } catch (e) {
      throw new Error(await getBlobErrorMessage(e, 'No se pudo generar tu reporte.'));
    }
  },
};
