import { useEffect, useState, type FormEvent } from 'react';
import { HeartPulse } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { calcularEdad, calcularIMC, clasificarIMC, hoyISO } from '../../utils/format';
import type { Estudiante, EstudianteForm, Genero } from '../../types';

interface Props {
  open: boolean;
  estudiante: Estudiante | null;
  cursoNombre?: string;
  onClose: () => void;
  onSubmit: (values: EstudianteForm) => Promise<void>;
}

interface FormState {
  nombre: string;
  apellidos: string;
  fechaNacimiento: string;
  genero: Genero;
  pesoKg: string;
  estatura: string;
  observacionesMedicas: string;
  alergias: string;
  restriccionesFisicas: string;
}

const VACIO: FormState = { nombre: '', apellidos: '', fechaNacimiento: '', genero: 'M', pesoKg: '', estatura: '', observacionesMedicas: '', alergias: '', restriccionesFisicas: '' };

export function EstudianteFormModal({ open, estudiante, cursoNombre, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<FormState>(VACIO);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      estudiante
        ? {
            nombre: estudiante.nombre,
            apellidos: estudiante.apellidos,
            fechaNacimiento: estudiante.fechaNacimiento,
            genero: estudiante.genero,
            pesoKg: String(estudiante.pesoKg),
            estatura: String(estudiante.estatura),
            observacionesMedicas: estudiante.observacionesMedicas ?? '',
            alergias: estudiante.alergias ?? '',
            restriccionesFisicas: estudiante.restriccionesFisicas ?? '',
          }
        : VACIO,
    );
  }, [open, estudiante]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const peso = Number(form.pesoKg.replace(',', '.'));
  const estatura = Number(form.estatura.replace(',', '.'));
  const imc = calcularIMC(peso, estatura);
  const edad = calcularEdad(form.fechaNacimiento);

  const validar = () => {
    const e: typeof errors = {};
    if (form.nombre.trim().length < 2) e.nombre = 'Ingresa el nombre.';
    if (form.apellidos.trim().length < 2) e.apellidos = 'Ingresa los apellidos.';
    if (!form.fechaNacimiento) e.fechaNacimiento = 'Selecciona la fecha de nacimiento.';
    else if (form.fechaNacimiento > hoyISO()) e.fechaNacimiento = 'La fecha no puede ser futura.';
    else if (edad !== null && (edad < 5 || edad > 100)) e.fechaNacimiento = 'Edad fuera de rango (5–100 años).';
    if (!Number.isFinite(peso) || peso < 15 || peso > 250) e.pesoKg = 'Peso entre 15 y 250 kg.';
    if (!Number.isFinite(estatura) || estatura < 80 || estatura > 230) e.estatura = 'Estatura entre 80 y 230 cm.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!validar()) return;
    setSaving(true);
    try {
      await onSubmit({
        nombre: form.nombre,
        apellidos: form.apellidos,
        fechaNacimiento: form.fechaNacimiento,
        genero: form.genero,
        pesoKg: Math.round(peso * 100) / 100,
        estatura: Math.round(estatura * 100) / 100,
        observacionesMedicas: form.observacionesMedicas,
        alergias: form.alergias,
        restriccionesFisicas: form.restriccionesFisicas,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={estudiante ? 'Editar estudiante' : 'Registrar estudiante'}
      description={cursoNombre ? `Curso: ${cursoNombre}` : undefined}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="estudiante-form" loading={saving}>
            {estudiante ? 'Guardar cambios' : 'Registrar'}
          </Button>
        </>
      }
    >
      <form id="estudiante-form" onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombres" htmlFor="est-nombre" error={errors.nombre}>
          <Input id="est-nombre" value={form.nombre} onChange={(e) => set('nombre', e.target.value)} aria-invalid={!!errors.nombre} autoFocus maxLength={100} />
        </Field>
        <Field label="Apellidos" htmlFor="est-apellidos" error={errors.apellidos}>
          <Input id="est-apellidos" value={form.apellidos} onChange={(e) => set('apellidos', e.target.value)} aria-invalid={!!errors.apellidos} maxLength={100} />
        </Field>
        <Field label="Fecha de nacimiento" htmlFor="est-fecha" error={errors.fechaNacimiento} hint={edad !== null && edad >= 0 ? `${edad} años` : undefined}>
          <Input id="est-fecha" type="date" max={hoyISO()} value={form.fechaNacimiento} onChange={(e) => set('fechaNacimiento', e.target.value)} aria-invalid={!!errors.fechaNacimiento} />
        </Field>
        <Field label="Género" htmlFor="est-genero">
          <Select id="est-genero" value={form.genero} onChange={(e) => set('genero', e.target.value as Genero)}>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </Select>
        </Field>
        <Field label="Peso (kg)" htmlFor="est-peso" error={errors.pesoKg}>
          <Input id="est-peso" inputMode="decimal" placeholder="58.5" value={form.pesoKg} onChange={(e) => set('pesoKg', e.target.value)} aria-invalid={!!errors.pesoKg} />
        </Field>
        <Field label="Estatura (cm)" htmlFor="est-estatura" error={errors.estatura}>
          <Input id="est-estatura" inputMode="decimal" placeholder="165" value={form.estatura} onChange={(e) => set('estatura', e.target.value)} aria-invalid={!!errors.estatura} />
        </Field>

        <div className="sm:col-span-2">
          <p className="mb-3 flex items-center gap-2 border-t border-brand-100 pt-4 text-sm font-bold text-brand-900">
            <HeartPulse className="h-4 w-4 text-rose-500" aria-hidden /> Ficha médica
            <span className="text-xs font-normal text-brand-500">(solo la ven profesores y administradores)</span>
          </p>
          <div className="grid gap-4">
            <Field label="Restricciones físicas" htmlFor="est-restr" hint='Ej.: "Lesión de rodilla". Si la hay, el sistema advertirá al registrar pruebas de alta intensidad.'>
              <Input id="est-restr" value={form.restriccionesFisicas} onChange={(e) => set('restriccionesFisicas', e.target.value)} maxLength={300} placeholder="Ninguna" />
            </Field>
            <Field label="Alergias" htmlFor="est-alergias">
              <Input id="est-alergias" value={form.alergias} onChange={(e) => set('alergias', e.target.value)} maxLength={300} placeholder="Ninguna" />
            </Field>
            <Field label="Observaciones médicas" htmlFor="est-obs">
              <textarea
                id="est-obs"
                rows={3}
                maxLength={500}
                value={form.observacionesMedicas}
                onChange={(e) => set('observacionesMedicas', e.target.value)}
                className="block w-full rounded-lg border border-brand-200 bg-white px-3 py-2 text-sm text-brand-900 placeholder:text-brand-400 focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/20"
                placeholder="Asma, medicación, autorización médica…"
              />
            </Field>
          </div>
        </div>

        <div className="rounded-xl bg-accent-50 px-4 py-3 text-sm text-accent-900 sm:col-span-2">
          <span className="font-semibold">IMC estimado: </span>
          {imc !== null ? (
            <>
              {imc.toFixed(1)} · {clasificarIMC(imc)}
            </>
          ) : (
            <span className="text-brand-500">completa peso y estatura</span>
          )}
        </div>
      </form>
    </Modal>
  );
}
