import { useMemo, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, HeartPulse, KeyRound, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/auth.service';
import { getErrorMessage } from '../services/api';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import { PasswordStrengthMeter } from '../components/auth/PasswordStrengthMeter';
import { HOME_BY_ROL } from '../config/roles';
import { evaluarPassword } from '../utils/password';

/**
 * Cambio OBLIGATORIO de contraseña tras un restablecimiento del administrador.
 * Mientras la cuenta tenga la contraseña temporal, ProtectedRoute envía aquí a la persona y el backend
 * rechaza (403) cualquier otro endpoint.
 */
export default function CambiarPasswordPage() {
  const { user, aplicarSesion, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [verPass, setVerPass] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const evaluacion = useMemo(
    () => evaluarPassword(nueva, { email: user?.email, nombre: user?.nombre }),
    [nueva, user?.email, user?.nombre],
  );

  if (!user) return <Navigate to="/login" replace />;
  if (!user.debeCambiarPassword) return <Navigate to={HOME_BY_ROL[user.rol]} replace />;

  const errActual = touched && !actual ? 'Ingresa la contraseña temporal.' : undefined;
  const errNueva = touched && evaluacion.errores.length > 0 ? evaluacion.errores.join(' · ') : undefined;
  const errConfirm = touched && confirmacion !== nueva ? 'Las contraseñas no coinciden.' : undefined;
  const iguales = !!actual && actual === nueva;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!actual || evaluacion.errores.length > 0 || confirmacion !== nueva || iguales) return;
    setLoading(true);
    setError(null);
    try {
      const res = await authService.cambiarPassword({ passwordActual: actual, passwordNueva: nueva, confirmacion });
      const usuario = aplicarSesion(res.access_token, res.usuario.nombre);
      toast.success('Contraseña actualizada. Ya puedes usar el sistema.');
      navigate(HOME_BY_ROL[usuario.rol], { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cambiar la contraseña.'));
      setActual('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-brand-50 px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(60% 50% at 8% 100%, rgba(120,214,206,0.35), transparent 70%), radial-gradient(55% 50% at 95% 95%, rgba(246,190,205,0.45), transparent 70%), radial-gradient(50% 45% at 50% 105%, rgba(176,143,255,0.35), transparent 70%)',
        }}
      />

      <div className="animate-slide-up relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-900 text-white shadow-xl shadow-brand-900/30">
            <HeartPulse className="h-7 w-7 text-accent-300" aria-hidden />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-950">Test Físicos</h1>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-2xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-brand-900/10 backdrop-blur sm:p-8"
        >
          <h2 className="flex items-center gap-2 text-xl font-bold text-brand-900">
            <ShieldCheck className="h-5 w-5 text-accent-600" aria-hidden /> Cambia tu contraseña
          </h2>

          <div role="status" className="mb-5 mt-3 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div className="leading-snug">
              <p className="font-semibold">Tu contraseña fue restablecida por el administrador.</p>
              <p className="mt-0.5">
                Por motivos de seguridad, debes cambiar la contraseña temporal por una propia antes de continuar utilizando el sistema.
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-5 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <Field label="Contraseña temporal" htmlFor="cp-actual" error={errActual}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" aria-hidden />
                <Input
                  id="cp-actual"
                  type={verPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="px-10"
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                  aria-invalid={!!errActual}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setVerPass((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-brand-400 hover:text-brand-700"
                  aria-label={verPass ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                >
                  {verPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <Field label="Nueva contraseña" htmlFor="cp-nueva" error={errNueva ?? (touched && iguales ? 'La nueva contraseña debe ser distinta de la temporal.' : undefined)}>
              <Input
                id="cp-nueva"
                type={verPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                aria-invalid={!!errNueva}
                disabled={loading}
              />
              <PasswordStrengthMeter evaluacion={evaluacion} vacia={nueva.length === 0} />
            </Field>

            <Field label="Confirmar nueva contraseña" htmlFor="cp-confirm" error={errConfirm}>
              <Input
                id="cp-confirm"
                type={verPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)}
                aria-invalid={!!errConfirm}
                disabled={loading}
              />
            </Field>
          </div>

          <Button type="submit" size="lg" className="mt-6 w-full" loading={loading} icon={<ShieldCheck className="h-5 w-5" />}>
            {loading ? 'Guardando…' : 'Guardar nueva contraseña'}
          </Button>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-4 flex w-full items-center justify-center gap-2 text-sm font-semibold text-brand-500 hover:text-brand-800"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
