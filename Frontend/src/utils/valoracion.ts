export type ValoracionKey = 'EXCELENTE' | 'BUENO' | 'REGULAR' | 'DEFICIENTE';

export interface ValoracionMeta {
  label: string;
  color: string;
  badge: string;
}

export const VALORACION_META: Record<ValoracionKey, ValoracionMeta> = {
  EXCELENTE: { label: 'Excelente', color: '#0f9d78', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  BUENO: { label: 'Bueno', color: '#5b14f0', badge: 'bg-accent-50 text-accent-700 ring-accent-200' },
  REGULAR: { label: 'Regular', color: '#e19a14', badge: 'bg-amber-50 text-amber-700 ring-amber-200' },
  DEFICIENTE: { label: 'Necesita mejorar', color: '#d9345a', badge: 'bg-rose-50 text-rose-700 ring-rose-200' },
};

export const VALORACION_ORDEN: ValoracionKey[] = ['EXCELENTE', 'BUENO', 'REGULAR', 'DEFICIENTE'];

/** Unifica las variantes que devuelve el backend ("Exelente", "Necesita Mejorar", "Deficiente"...). */
export function normalizarValoracion(v?: string | null): ValoracionKey | null {
  if (!v) return null;
  const s = v
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
  if (s.startsWith('ex')) return 'EXCELENTE';
  if (s.startsWith('bue')) return 'BUENO';
  if (s.startsWith('reg')) return 'REGULAR';
  return 'DEFICIENTE';
}

export function agruparDistribucion(dist: Record<string, number>): Record<ValoracionKey, number> {
  const out: Record<ValoracionKey, number> = { EXCELENTE: 0, BUENO: 0, REGULAR: 0, DEFICIENTE: 0 };
  Object.entries(dist).forEach(([k, n]) => {
    const key = normalizarValoracion(k);
    if (key) out[key] += Number(n) || 0;
  });
  return out;
}
