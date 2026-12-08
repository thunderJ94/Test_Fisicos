import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, HeartPulse, Lock, LogIn, ShieldAlert, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { Button } from '../components/ui/Button';
import { TurnstileWidget, type TurnstileHandle } from '../components/auth/TurnstileWidget';
import { Field, Input } from '../components/ui/Field';
import { HOME_BY_ROL, RUTA_CAMBIO_PASSWORD, puedeAcceder } from '../config/roles';

type LoginError =
  | { kind: 'locked'; message: string }
  | { kind: 'attempts'; message: string; attempts: number }
  | { kind: 'generic'; message: string };

function clasificarError(e: unknown): LoginError {
  const message = getErrorMessage(e, 'No se pudo iniciar sesión.');
  const lower = message.toLowerCase();
  if (lower.includes('bloquead')) return { kind: 'locked', message };
  const m = /intentos fallidos:\s*(\d+)\s*\/\s*3/i.exec(message);
  if (m) {
    const attempts = Number(m[1]);
    if (attempts >= 3) {
      return {
        kind: 'locked',
        message: 'Cuenta bloqueada por 3 intentos fallidos. Podrás volver a intentarlo en unos 15 minutos.',
      };
    }
    return { kind: 'attempts', message, attempts };
  }
  return { kind: 'generic', message };
}

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { from?: string } | null;
  const from = estado?.from;

  /** Dashboard del rol; si venía de una ruta protegida y su rol puede abrirla, vuelve a ella. */
  const destino = (rol: keyof typeof HOME_BY_ROL) => (from && puedeAcceder(rol, from) ? from : HOME_BY_ROL[rol]);

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  /** Token de Cloudflare Turnstile; null mientras se verifica, expira o falla. */
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  /** Evita envíos duplicados aunque el usuario pulse varias veces antes de que React pinte `loading`. */
  const enviando = useRef(false);

  if (user) return <Navigate to={user.debeCambiarPassword ? RUTA_CAMBIO_PASSWORD : destino(user.rol)} replace />;

  const idError = touched && identificador.trim().length === 0 ? 'Ingresa tu usuario.' : undefined;
  const passError = touched && password.length === 0 ? 'Ingresa tu contraseña.' : undefined;
  const locked = error?.kind === 'locked';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (enviando.current || !identificador.trim() || !password) return;
    if (!turnstileToken) {
      setError({ kind: 'generic', message: 'Completa la verificación de seguridad antes de ingresar.' });
      return;
    }
    enviando.current = true;
    setLoading(true);
    setError(null);
    try {
      const usuario = await login(identificador, password, turnstileToken);
      navigate(usuario.debeCambiarPassword ? RUTA_CAMBIO_PASSWORD : destino(usuario.rol), { replace: true });
    } catch (err) {
      setError(clasificarError(err));
      setPassword('');
      turnstileRef.current?.reiniciar();
    } finally {
      enviando.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-brand-50 px-4 py-10">
      {/* Fondo con degradado suave (misma atmósfera de la paleta) */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(60% 50% at 8% 100%, rgba(120,214,206,0.35), transparent 70%), radial-gradient(55% 50% at 95% 95%, rgba(246,190,205,0.45), transparent 70%), radial-gradient(50% 45% at 50% 105%, rgba(176,143,255,0.35), transparent 70%)',
        }}
      />

      <div className="animate-slide-up relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-900 text-white shadow-xl shadow-brand-900/30">
            <HeartPulse className="h-7 w-7 text-accent-300" aria-hidden />
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-950">Test Físicos</h1>
          <p className="mt-1 text-sm text-brand-500">Seguimiento de pruebas físicas · Educación Física</p>
        </div>

        <form
          onSubmit={onSubmit}
          noValidate
          className="rounded-2xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-brand-900/10 backdrop-blur sm:p-8"
        >
          <h2 className="text-xl font-bold text-brand-900">Iniciar sesión</h2>
          <p className="mb-6 mt-1 text-sm text-brand-500">Accede con tu cuenta</p>

          {error && (
            <div
              role="alert"
              className={`mb-5 flex gap-3 rounded-xl border p-3.5 text-sm ${
                error.kind === 'locked'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {error.kind === 'locked' ? (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              )}
              <div className="flex-1">
                <p className="font-semibold">
                  {error.kind === 'locked' ? 'Cuenta bloqueada temporalmente' : 'No pudimos iniciar tu sesión'}
                </p>
                <p className="mt-0.5 leading-snug">{error.message}</p>
                {error.kind === 'attempts' && (
                  <div className="mt-2.5 flex items-center gap-1.5" aria-label={`${error.attempts} de 3 intentos`}>
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 w-8 rounded-full ${n <= error.attempts ? 'bg-rose-500' : 'bg-rose-200'}`}
                      />
                    ))}
                    <span className="ml-1 text-xs font-medium">
                      {3 - error.attempts === 1 ? 'Te queda 1 intento' : `Te quedan ${3 - error.attempts} intentos`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <Field label="Nombre de usuario" htmlFor="identificador" error={idError}>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" aria-hidden />
                <Input
                  id="identificador"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="tu usuario"
                  className="pl-10"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  aria-invalid={!!idError}
                  disabled={loading}
                />
              </div>
            </Field>

            <Field label="Contraseña" htmlFor="password" error={passError}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" aria-hidden />
                <Input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="px-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!passError}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-brand-400 hover:text-brand-700"
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <TurnstileWidget ref={turnstileRef} onToken={setTurnstileToken} disabled={loading} />
          </div>

          <Button type="submit" size="lg" className="mt-4 w-full" loading={loading} disabled={locked || loading || !turnstileToken} icon={<LogIn className="h-5 w-5" />}>
            {loading ? 'Verificando…' : 'Ingresar'}
          </Button>
          {locked && (
            <p className="mt-3 text-center text-xs text-brand-500">
              El acceso se habilitará automáticamente cuando termine el bloqueo. Recarga la página para reintentar.
            </p>
          )}
          <p className="mt-5 text-center text-sm text-brand-500">Si olvidaste tu contraseña, comunícate con el administrador del sistema.</p>
        </form>
      </div>
    </div>
  );
}
