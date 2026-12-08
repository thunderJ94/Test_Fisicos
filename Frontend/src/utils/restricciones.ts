/**
 * Compatibilidad ficha médica ↔ intensidad de la prueba.
 * DEBE mantenerse igual a Backend/src/common/restricciones.ts (el backend es quien impone la regla;
 * esto solo permite mostrar la alerta antes de enviar).
 */
import type { Estudiante, TipoPrueba } from '../types';

export type NivelRestriccion = 'NINGUNA' | 'ADVERTENCIA' | 'BLOQUEO';

export interface EvaluacionRestriccion {
  nivel: NivelRestriccion;
  motivo: string | null;
}

const GRAVES = /(cardi|coraz|arritmi|soplo|epilep|convulsi|desmay|sincope|hipertens)/;
const VACIAS = new Set(['', 'ninguna', 'ninguno', 'no', 'n/a', 'na', 'sin restricciones', 'sin restriccion', 'no tiene']);
const limpiar = (s?: string | null) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export function evaluarRestriccion(
  e: Pick<Estudiante, 'restriccionesFisicas' | 'observacionesMedicas'>,
  prueba: TipoPrueba,
): EvaluacionRestriccion {
  const restriccion = limpiar(e.restriccionesFisicas);
  const hay = !VACIAS.has(restriccion);
  const grave = GRAVES.test(restriccion) || GRAVES.test(limpiar(e.observacionesMedicas));

  if (prueba === 'COOPER') {
    if (grave) return { nivel: 'BLOQUEO', motivo: 'Condición cardíaca/neurológica registrada: el Test de Cooper (alta intensidad) no es compatible.' };
    if (hay) return { nivel: 'ADVERTENCIA', motivo: `Restricción física registrada ("${e.restriccionesFisicas}"): el Test de Cooper es de alta intensidad.` };
    return { nivel: 'NINGUNA', motivo: null };
  }
  if (grave) return { nivel: 'ADVERTENCIA', motivo: 'Condición cardíaca/neurológica registrada: confirma que cuenta con autorización médica.' };
  return { nivel: 'NINGUNA', motivo: null };
}

export const tieneFichaMedica = (e: Pick<Estudiante, 'restriccionesFisicas' | 'alergias' | 'observacionesMedicas'>) =>
  !VACIAS.has(limpiar(e.restriccionesFisicas)) || !VACIAS.has(limpiar(e.alergias)) || !VACIAS.has(limpiar(e.observacionesMedicas));
