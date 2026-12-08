import { Check, Circle } from 'lucide-react';
import { NIVEL_META, type EvaluacionPassword } from '../../utils/password';

/** Medidor en tiempo real: barra de 3 segmentos (Débil 🔴 · Intermedio 🟡 · Fuerte 🟢) + checklist. */
export function PasswordStrengthMeter({ evaluacion, vacia }: { evaluacion: EvaluacionPassword; vacia: boolean }) {
  const meta = NIVEL_META[evaluacion.nivel];
  const segmentos = vacia ? 0 : meta.segmentos;

  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="flex items-center gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={3} aria-valuenow={segmentos} aria-label="Fortaleza de la contraseña">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${n <= segmentos ? meta.barra : 'bg-brand-100'}`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-xs font-bold ${vacia ? 'text-brand-400' : meta.texto}`}>
        {vacia ? 'Escribe una contraseña' : `${meta.emoji} ${meta.label}`}
      </p>

      <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {evaluacion.criterios.map((c) => (
          <li
            key={c.id}
            className={`flex items-center gap-1.5 text-xs ${c.cumple ? 'font-medium text-emerald-700' : 'text-brand-500'}`}
          >
            {c.cumple ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <Circle className="h-3 w-3 shrink-0" aria-hidden />}
            {c.label}
            {!c.obligatorio && <span className="text-brand-400">(recomendado)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
