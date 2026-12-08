import { useEffect, useState } from 'react';
import { AlertTriangle, KeyRound } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Feedback';
import { InsigniasGrid } from '../insignias/InsigniaBadge';
import { estudiantesService } from '../../services/estudiantes.service';
import { CredencialesEstudianteSection } from './CredencialesEstudianteSection';
import { calcularEdad, calcularIMC, clasificarIMC } from '../../utils/format';
import type { Estudiante, Insignia } from '../../types';

const dato = (v?: string | null) => (v && v.trim() ? v : 'Ninguna registrada');

export function PerfilEstudianteModal({
  estudiante,
  onClose,
  onCuentaCambio,
}: {
  estudiante: Estudiante | null;
  onClose: () => void;
  onCuentaCambio?: () => void;
}) {
  const [insignias, setInsignias] = useState<Insignia[] | null>(null);

  useEffect(() => {
    setInsignias(null);
    if (!estudiante) return;
    estudiantesService.insignias(estudiante.idEstudiante).then(setInsignias).catch(() => setInsignias([]));
  }, [estudiante]);

  if (!estudiante) return null;
  const imc = calcularIMC(estudiante.pesoKg, estudiante.estatura);
  const hayRestriccion = !!estudiante.restriccionesFisicas?.trim() && !/^(ninguna|no|n\/a)$/i.test(estudiante.restriccionesFisicas.trim());

  return (
    <Modal open onClose={onClose} title={`${estudiante.nombre} ${estudiante.apellidos}`} description="Perfil del estudiante" size="lg">
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 text-sm font-bold text-brand-900">Datos físicos</h3>
          <p className="text-sm text-brand-600">
            {calcularEdad(estudiante.fechaNacimiento) ?? '—'} años · {estudiante.pesoKg.toFixed(1)} kg · {estudiante.estatura.toFixed(0)} cm · IMC {imc?.toFixed(1) ?? '—'} ({clasificarIMC(imc)})
          </p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-bold text-brand-900">Ficha médica</h3>
          {hayRestriccion && (
            <p className="mb-2 flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-sm font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> Tiene restricciones físicas
            </p>
          )}
          <dl className="space-y-1.5 text-sm">
            <div><dt className="inline font-semibold text-brand-700">Restricciones: </dt><dd className="inline text-brand-600">{dato(estudiante.restriccionesFisicas)}</dd></div>
            <div><dt className="inline font-semibold text-brand-700">Alergias: </dt><dd className="inline text-brand-600">{dato(estudiante.alergias)}</dd></div>
            <div><dt className="inline font-semibold text-brand-700">Observaciones: </dt><dd className="inline text-brand-600">{dato(estudiante.observacionesMedicas)}</dd></div>
          </dl>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-bold text-brand-900">Insignias</h3>
          {insignias === null ? <Spinner label="Cargando insignias…" /> : <InsigniasGrid insignias={insignias} />}
        </section>

        <section className="border-t border-brand-100 pt-4">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-brand-900"><KeyRound className="h-4 w-4" aria-hidden /> Acceso del estudiante</h3>
          <p className="mb-3 text-xs text-brand-500">Usuario y contraseña para que el estudiante vea sus calificaciones, insignias y reporte PDF.</p>
          <CredencialesEstudianteSection estudiante={estudiante} onCambio={onCuentaCambio} />
        </section>
      </div>
    </Modal>
  );
}
