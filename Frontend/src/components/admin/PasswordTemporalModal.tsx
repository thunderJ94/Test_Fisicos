import { useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import type { ResultadoRestablecimiento } from '../../types';

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** Texto para comunicar al profesor (lo entrega el administrador por un canal seguro). */
export function mensajeParaProfesor(resultado: ResultadoRestablecimiento): string {
  return (
    (resultado.tipo === 'creacion' ? 'Credenciales de acceso a TEST FISICOS\n\n' : 'Contraseña restablecida por el administrador\n\n') +
    `Usuario: ${resultado.profesor.usuario ?? resultado.profesor.nombre}\n` +
    `Contraseña temporal: ${resultado.passwordTemporal}\n\n` +
    'Por seguridad, debes cambiar esta contraseña obligatoriamente durante tu primer inicio de sesión.'
  );
}

/**
 * Muestra la contraseña temporal UNA SOLA VEZ. El backend solo guarda su hash: al cerrar esta ventana
 * la contraseña desaparece y no se puede recuperar (habría que generar otra).
 */
export function PasswordTemporalModal({
  resultado,
  onClose,
}: {
  resultado: ResultadoRestablecimiento | null;
  onClose: () => void;
}) {
  const [copiado, setCopiado] = useState<'password' | 'mensaje' | null>(null);
  const [haCopiado, setHaCopiado] = useState(false);
  const [avisado, setAvisado] = useState(false);

  if (!resultado) return null;

  const copiarTexto = async (que: 'password' | 'mensaje') => {
    const ok = await copiar(que === 'password' ? resultado.passwordTemporal : mensajeParaProfesor(resultado));
    if (ok) {
      setCopiado(que);
      setHaCopiado(true);
      window.setTimeout(() => setCopiado(null), 2500);
    }
  };

  const intentarCerrar = () => {
    if (haCopiado || avisado) {
      onClose();
      return;
    }
    setAvisado(true);
  };

  return (
    <Modal
      open
      onClose={intentarCerrar}
      title={resultado.tipo === 'creacion' ? 'PROFESOR CREADO CORRECTAMENTE' : 'Contraseña temporal generada'}
      description="Entrega estas credenciales al profesor por un canal seguro."
      footer={
        <>
          <Button variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={() => void copiarTexto('mensaje')}>
            {copiado === 'mensaje' ? 'Mensaje copiado' : 'Copiar mensaje completo'}
          </Button>
          <Button onClick={intentarCerrar}>{avisado && !haCopiado ? 'Cerrar de todos modos' : 'Listo, cerrar'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div role="alert" className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p className="leading-snug">
            <strong>Se muestra una sola vez.</strong> No se guarda en texto plano ni se podrá consultar después. Comunícala al profesor por un
            medio seguro (en persona o por un canal privado). El profesor deberá cambiarla obligatoriamente en su primer inicio de sesión.
          </p>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-brand-800">Nombre de usuario</p>
          <code className="block break-all rounded-lg border border-brand-200 bg-brand-50 px-3 py-2.5 font-mono text-base font-bold text-brand-950">{resultado.profesor.usuario ?? resultado.profesor.nombre}</code>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-brand-800">Contraseña temporal</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 select-all break-all rounded-lg border border-brand-200 bg-brand-50 px-3 py-2.5 font-mono text-base font-bold tracking-wide text-brand-950">
              {resultado.passwordTemporal}
            </code>
            <Button variant="secondary" icon={copiado === 'password' ? <Check className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />} onClick={() => void copiarTexto('password')}>
              {copiado === 'password' ? 'Copiada' : 'Copiar'}
            </Button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-brand-800">Mensaje para el profesor</p>
          <pre className="whitespace-pre-wrap rounded-lg border border-brand-100 bg-white p-3 font-sans text-sm leading-relaxed text-brand-700">
            {mensajeParaProfesor(resultado)}
          </pre>
        </div>

        {avisado && !haCopiado && (
          <p role="alert" className="text-sm font-semibold text-rose-600">
            Aún no copiaste la contraseña. Si cierras ahora no podrás volver a verla.
          </p>
        )}
      </div>
    </Modal>
  );
}
