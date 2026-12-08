import { Modal } from '../ui/Modal';
import { CredencialesEstudianteSection } from './CredencialesEstudianteSection';
import type { Estudiante } from '../../types';

/** Ventana de credenciales (usuario/contraseña) de un estudiante, abierta desde la tabla de estudiantes. */
export function CredencialesEstudianteModal({
  estudiante,
  onClose,
  onCambio,
}: {
  estudiante: Estudiante | null;
  onClose: () => void;
  onCambio?: () => void;
}) {
  if (!estudiante) return null;
  return (
    <Modal
      open
      onClose={onClose}
      title="Acceso del estudiante"
      description={`${estudiante.nombre} ${estudiante.apellidos}`}
      size="md"
    >
      <CredencialesEstudianteSection estudiante={estudiante} onCambio={onCambio} />
    </Modal>
  );
}
