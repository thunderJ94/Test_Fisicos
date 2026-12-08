/**
 * Compatibilidad entre la ficha médica y la intensidad de la prueba.
 * Debe mantenerse igual a frontend/src/utils/restricciones.ts.
 *
 *  - BLOQUEO: no se puede registrar (condición cardíaca/neurológica + prueba de alta intensidad).
 *  - ADVERTENCIA: se puede registrar solo si el profesor confirma el riesgo.
 *  - NINGUNA: sin problema.
 */
export type NivelRestriccion = 'NINGUNA' | 'ADVERTENCIA' | 'BLOQUEO';
export type PruebaIntensidad = 'ROCKPORT' | 'COOPER';

export interface EvaluacionRestriccion {
  nivel: NivelRestriccion;
  motivo: string | null;
}

const GRAVES = /(cardi|coraz|arritmi|soplo|epilep|convulsi|desmay|sincope|hipertens)/;
const VACIAS = new Set(['', 'ninguna', 'ninguno', 'no', 'n/a', 'na', 'sin restricciones', 'sin restriccion', 'no tiene']);

const limpiar = (s?: string | null) =>
  (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export function evaluarRestriccion(
  restriccionesFisicas: string | null | undefined,
  observacionesMedicas: string | null | undefined,
  prueba: PruebaIntensidad,
): EvaluacionRestriccion {
  const restriccion = limpiar(restriccionesFisicas);
  const observacion = limpiar(observacionesMedicas);
  const hayRestriccion = !VACIAS.has(restriccion);
  const grave = GRAVES.test(restriccion) || GRAVES.test(observacion);

  if (prueba === 'COOPER') {
    if (grave) {
      return { nivel: 'BLOQUEO', motivo: 'Condición cardíaca/neurológica registrada: el Test de Cooper (alta intensidad) no es compatible.' };
    }
    if (hayRestriccion) {
      return { nivel: 'ADVERTENCIA', motivo: `Restricción física registrada ("${restriccionesFisicas}"): el Test de Cooper es de alta intensidad.` };
    }
    return { nivel: 'NINGUNA', motivo: null };
  }

  if (grave) {
    return { nivel: 'ADVERTENCIA', motivo: 'Condición cardíaca/neurológica registrada: confirma que cuenta con autorización médica.' };
  }
  return { nivel: 'NINGUNA', motivo: null };
}
