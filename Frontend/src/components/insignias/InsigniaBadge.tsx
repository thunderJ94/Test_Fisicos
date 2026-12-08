import { Award, CalendarCheck, Footprints, Shield, TrendingUp, Trophy, type LucideIcon } from 'lucide-react';
import type { Insignia } from '../../types';

const ICONOS: Record<string, LucideIcon> = { Footprints, CalendarCheck, Shield, Trophy, TrendingUp };

/** Medalla virtual. `bloqueada` la muestra en gris (para catálogos "por ganar"). */
export function InsigniaBadge({ insignia, bloqueada = false }: { insignia: Insignia; bloqueada?: boolean }) {
  const Icon = ICONOS[insignia.icono] ?? Award;
  return (
    <div
      className={`flex w-28 flex-col items-center text-center ${bloqueada ? 'opacity-40 grayscale' : ''}`}
      title={insignia.descripcion}
    >
      <span
        className="flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white"
        style={{ background: `linear-gradient(145deg, ${insignia.color}, ${insignia.color}cc)`, boxShadow: `0 8px 18px ${insignia.color}55` }}
      >
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <p className="mt-2 text-xs font-bold leading-tight text-brand-900">{insignia.nombre}</p>
    </div>
  );
}

export function InsigniasGrid({ insignias, vacio = 'Aún no ha ganado insignias.' }: { insignias: Insignia[]; vacio?: string }) {
  if (insignias.length === 0) return <p className="text-sm text-brand-500">{vacio}</p>;
  return (
    <div className="flex flex-wrap gap-4">
      {insignias.map((i) => (
        <InsigniaBadge key={i.codigo} insignia={i} />
      ))}
    </div>
  );
}
