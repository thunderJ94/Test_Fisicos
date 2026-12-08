export interface DefinicionInsignia {
  codigo: string;
  nombre: string;
  descripcion: string;
  /** Nombre de icono (lucide-react) que usa el frontend */
  icono: string;
  /** Color hex del medallón */
  color: string;
}

/** Umbrales de VO2 máx (ml/kg/min) para "Resistencia de Acero". */
export const UMBRAL_VO2_ACERO = { M: 45, F: 38 } as const;

export const CATALOGO_INSIGNIAS: DefinicionInsignia[] = [
  { codigo: 'PRIMER_PASO', nombre: 'Primer Paso', descripcion: 'Completaste tu primera prueba física.', icono: 'Footprints', color: '#0f9d78' },
  { codigo: 'CONSTANCIA', nombre: 'Constancia', descripcion: 'Completaste 3 pruebas físicas.', icono: 'CalendarCheck', color: '#5b14f0' },
  { codigo: 'RESISTENCIA_ACERO', nombre: 'Resistencia de Acero', descripcion: `Superaste el umbral de VO2 máx (${UMBRAL_VO2_ACERO.M} ml/kg/min en varones, ${UMBRAL_VO2_ACERO.F} en mujeres).`, icono: 'Shield', color: '#475569' },
  { codigo: 'ATLETA_EXCELENTE', nombre: 'Atleta Excelente', descripcion: 'Obtuviste valoración "Excelente" en una prueba.', icono: 'Trophy', color: '#e19a14' },
  { codigo: 'SUPERACION', nombre: 'Superación', descripcion: 'Mejoraste al menos 5% tu mejor VO2 máx anterior.', icono: 'TrendingUp', color: '#d9345a' },
];
