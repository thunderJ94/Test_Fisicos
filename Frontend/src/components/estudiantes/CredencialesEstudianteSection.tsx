import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { Spinner } from '../ui/Feedback';
import { PasswordStrengthMeter } from '../auth/PasswordStrengthMeter';
import { estudiantesService } from '../../services/estudiantes.service';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { evaluarPassword } from '../../utils/password';
import { formatFecha } from '../../utils/format';
import type { EstadoCuentaEstudiante, Estudiante } from '../../types';

const USUARIO_RE = /^[a-z0-9][a-z0-9._-]{3,29}$/;

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Sugerencia editable: nombre.apellido (sin tildes ni espacios). */
function sugerirUsuario(e: Estudiante): string {
  const base = `${sinTildes(e.nombre).split(' ')[0]}.${sinTildes(e.apellidos).split(' ')[0]}`
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  return base.slice(0, 30);
}

interface Props {
  estudiante: Estudiante;
  /** Se llama tras crear el usuario (para refrescar la marca "Acceso creado" de la tabla). */
  onCambio?: () => void;
}

/**
 * Credenciales de un estudiante: el profesor crea su usuario y contraseña (sin correo), consulta si ya existen
 * y restablece la contraseña si el estudiante la olvida. Solo se puede tener UN usuario por estudiante: si ya existe,
 * solo se ofrece restablecer la contraseña.
 */
export function CredencialesEstudianteSection({ estudiante, onCambio }: Props) {
  const toast = useToast();
  const [estado, setEstado] = useState<EstadoCuentaEstudiante | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [usuario, setUsuario] = useState(() => sugerirUsuario(estudiante));
  const [password, setPassword] = useState('');
  const [verPass, setVerPass] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setErrorCarga(null);
    try {
      setEstado(await estudiantesService.estadoCuenta(estudiante.idEstudiante));
    } catch (e) {
      setErrorCarga(getErrorMessage(e, 'No se pudo consultar el acceso del estudiante.'));
    }
  }, [estudiante.idEstudiante]);

  useEffect(() => {
    setEstado(null);
    setPassword('');
    setError(null);
    setUsuario(sugerirUsuario(estudiante));
    void cargar();
  }, [estudiante, cargar]);

  const usuarioNormalizado = usuario.trim().toLowerCase();
  const evaluacion = useMemo(
    () =>
      evaluarPassword(password, {
        email: estado?.tieneCuenta ? (estado.usuario ?? undefined) : usuarioNormalizado,
        nombre: estudiante.nombre,
        apellido: estudiante.apellidos,
      }),
    [password, usuarioNormalizado, estado, estudiante.nombre, estudiante.apellidos],
  );
  const usuarioValido = USUARIO_RE.test(usuarioNormalizado);
  const passwordValida = evaluacion.errores.length === 0;

  const crear = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!usuarioValido || !passwordValida) return;
    setGuardando(true);
    setError(null);
    try {
      await estudiantesService.crearCuenta(estudiante.idEstudiante, usuarioNormalizado, password);
      toast.success(`Usuario "${usuarioNormalizado}" creado. El estudiante ya puede iniciar sesión.`);
      setPassword('');
      await cargar();
      onCambio?.();
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo crear el usuario.'));
      void cargar();
    } finally {
      setGuardando(false);
    }
  };

  const restablecer = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!passwordValida) return;
    setGuardando(true);
    setError(null);
    try {
      await estudiantesService.restablecerPassword(estudiante.idEstudiante, password);
      toast.success('Contraseña restablecida. La anterior ya no funciona.');
      setPassword('');
      await cargar();
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo restablecer la contraseña.'));
    } finally {
      setGuardando(false);
    }
  };

  if (errorCarga) {
    return (
      <p role="alert" className="text-sm font-medium text-rose-600">
        {errorCarga}{' '}
        <button type="button" onClick={() => void cargar()} className="font-semibold underline">
          Reintentar
        </button>
      </p>
    );
  }
  if (!estado) return <Spinner label="Consultando acceso…" />;

  const campoPassword = (id: string, label: string) => (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <Input
          id={id}
          type={verPass ? 'text' : 'password'}
          autoComplete="new-password"
          className="pr-10"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={guardando}
        />
        <button
          type="button"
          onClick={() => setVerPass((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-brand-400 hover:text-brand-700"
          aria-label={verPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {verPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {password.length > 0 && <PasswordStrengthMeter evaluacion={evaluacion} vacia={false} />}
    </Field>
  );

  return (
    <div>
      {estado.tieneCuenta ? (
        <>
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div className="leading-snug">
              <p className="font-semibold">Este estudiante ya tiene usuario</p>
              <p className="mt-0.5">
                Usuario: <strong className="font-mono">{estado.usuario}</strong>
                {estado.passwordActualizadaEn && <> · contraseña definida el {formatFecha(estado.passwordActualizadaEn)}</>}
              </p>
              {estado.activo === false && <p className="mt-0.5 font-semibold text-amber-800">La cuenta está desactivada.</p>}
            </div>
          </div>

          <form onSubmit={restablecer} className="space-y-3">
            {campoPassword(`rst-pass-${estudiante.idEstudiante}`, 'Nueva contraseña')}
            <p className="text-xs text-brand-500">
              No se crea otra cuenta: se reemplaza la contraseña. La anterior y las sesiones abiertas del estudiante dejan de funcionar.
            </p>
            <Button type="submit" icon={<KeyRound className="h-4 w-4" />} loading={guardando} disabled={!passwordValida}>
              Restablecer contraseña
            </Button>
          </form>
        </>
      ) : (
        <form onSubmit={crear} className="space-y-3">
          <p className="text-xs text-brand-500">
            El estudiante ingresará con este usuario y contraseña (no necesita correo). Entrégaselos personalmente.
          </p>
          <Field
            label="Usuario"
            htmlFor={`cta-usuario-${estudiante.idEstudiante}`}
            error={usuario && !usuarioValido ? '4-30 caracteres: minúsculas, números, punto, guion o guion bajo.' : undefined}
          >
            <Input
              id={`cta-usuario-${estudiante.idEstudiante}`}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nombre.apellido"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              aria-invalid={!!usuario && !usuarioValido}
              disabled={guardando}
            />
          </Field>
          {campoPassword(`cta-pass-${estudiante.idEstudiante}`, 'Contraseña inicial')}
          <Button type="submit" icon={<UserPlus className="h-4 w-4" />} loading={guardando} disabled={!usuarioValido || !passwordValida}>
            Crear usuario y contraseña
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
