import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import type { Curso } from '../../types';

interface CursoFormModalProps {
  open: boolean;
  curso: Curso | null;
  onClose: () => void;
  onSubmit: (values: { nombre: string; gestion: string }) => Promise<void>;
}

export function CursoFormModal({ open, curso, onClose, onSubmit }: CursoFormModalProps) {
  const [nombre, setNombre] = useState('');
  const [gestion, setGestion] = useState('');
  const [errors, setErrors] = useState<{ nombre?: string; gestion?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNombre(curso?.nombre ?? '');
      setGestion(curso?.gestion ?? String(new Date().getFullYear()));
      setErrors({});
    }
  }, [open, curso]);

  const validar = () => {
    const e: typeof errors = {};
    const n = nombre.trim();
    if (n.length < 3) e.nombre = 'El nombre debe tener al menos 3 caracteres.';
    else if (n.length > 150) e.nombre = 'Máximo 150 caracteres.';
    if (!/^\d{4}$/.test(gestion.trim())) e.gestion = 'Ingresa un año válido (ej. 2026).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    try {
      await onSubmit({ nombre: nombre.trim(), gestion: gestion.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={curso ? 'Editar curso' : 'Nuevo curso'}
      description="Datos generales del curso o paralelo."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="curso-form" loading={saving}>
            {curso ? 'Guardar cambios' : 'Crear curso'}
          </Button>
        </>
      }
    >
      <form id="curso-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nombre del curso" htmlFor="curso-nombre" error={errors.nombre} hint="Ej: 5to de Secundaria A">
          <Input
            id="curso-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-invalid={!!errors.nombre}
            autoFocus
            maxLength={150}
          />
        </Field>
        <Field label="Gestión" htmlFor="curso-gestion" error={errors.gestion}>
          <Input
            id="curso-gestion"
            inputMode="numeric"
            value={gestion}
            onChange={(e) => setGestion(e.target.value)}
            aria-invalid={!!errors.gestion}
            maxLength={4}
          />
        </Field>
      </form>
    </Modal>
  );
}
