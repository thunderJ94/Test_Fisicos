interface TooltipEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  unit?: string;
  /** Si se define, usa este campo del dato como título (ej. nombre completo). */
  titleKey?: string;
}

/** Tooltip estilizado reutilizable para Recharts: <Tooltip content={<ChartTooltip unit="ml/kg/min" />} /> */
export function ChartTooltip({ active, payload, label, unit, titleKey }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const first = payload[0];
  const title = titleKey ? String(first.payload?.[titleKey] ?? label ?? '') : String(label ?? first.name ?? '');
  return (
    <div className="rounded-xl border border-brand-100 bg-white px-3.5 py-2.5 shadow-lg shadow-brand-900/10">
      {title && <p className="mb-1 text-xs font-semibold text-brand-500">{title}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-sm font-bold text-brand-900">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? '#5b14f0' }} aria-hidden />
          {typeof p.value === 'number' ? p.value.toLocaleString('es-BO', { maximumFractionDigits: 2 }) : p.value}
          {unit && <span className="text-xs font-medium text-brand-500">{unit}</span>}
        </p>
      ))}
    </div>
  );
}
