import type { ReactNode } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

interface StatCardProps {
  label: string;
  value: string | number;
  caption?: string;
  icon: ReactNode;
  /** Clases del contenedor del icono, ej: "bg-accent-50 text-accent-600" */
  tone?: string;
  /** Color de la mini-gráfica */
  color?: string;
  spark?: number[];
}

export function StatCard({
  label,
  value,
  caption,
  icon,
  tone = 'bg-accent-50 text-accent-600',
  color = '#5b14f0',
  spark,
}: StatCardProps) {
  const data = (spark ?? []).map((v, i) => ({ i, v }));
  const gradientId = `spark-${label.replace(/\W/g, '')}`;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 shadow-sm shadow-brand-900/[0.03]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-brand-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950">{value}</p>
          {caption && <p className="mt-1 text-xs font-medium text-brand-500">{caption}</p>}
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      </div>
      {data.length > 1 && (
        <div className="-mx-5 -mb-5 mt-3 h-12" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
