export type ValoracionNormalizada = 'Excelente' | 'Bueno' | 'Regular' | 'Deficiente';

/** Unifica variantes históricas ("Exelente", "Necesita Mejorar", "Deficiente"...). */
export function normalizarValoracion(v?: string | null): ValoracionNormalizada | null {
  if (!v) return null;
  const s = v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (s.startsWith('ex')) return 'Excelente';
  if (s.startsWith('bue')) return 'Bueno';
  if (s.startsWith('reg')) return 'Regular';
  return 'Deficiente';
}
