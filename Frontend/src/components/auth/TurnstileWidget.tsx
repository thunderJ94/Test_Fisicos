import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react';

const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Acción del widget; el backend comprueba que el token se emitió para "login". */
export const TURNSTILE_ACTION = 'login';

/** Site Key pública (variable de entorno del frontend). Nunca se escribe en los componentes. */
const SITE_KEY: string = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

interface TurnstileApi {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

/** Carga el script oficial de Cloudflare una sola vez. Si falla, permite reintentar. */
function cargarScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const fallo = () => {
      scriptPromise = null;
      document.getElementById(SCRIPT_ID)?.remove();
      reject(new Error('No se pudo cargar Cloudflare Turnstile'));
    };
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fallo());
    script.onerror = fallo;
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export interface TurnstileHandle {
  /** Descarta el token actual y pide un desafío nuevo (cada token vale una sola vez). */
  reiniciar: () => void;
}

interface TurnstileWidgetProps {
  /** Token válido, o null mientras se verifica, expira o falla. */
  onToken: (token: string | null) => void;
  disabled?: boolean;
  ref?: Ref<TurnstileHandle>;
}

type Estado = 'cargando' | 'verificando' | 'listo' | 'error' | 'config';

const MENSAJES: Partial<Record<Estado, string>> = {
  error: 'No se pudo completar la verificación. Pulsa ↻ para intentarlo de nuevo.',
  config: 'La verificación de seguridad no está configurada (falta VITE_TURNSTILE_SITE_KEY). Contacta al administrador.',
};

/** Widget de Cloudflare Turnstile (modo explícito) integrado en el estilo de TEST FISICOS. */
export function TurnstileWidget({ onToken, disabled, ref }: TurnstileWidgetProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const [estado, setEstado] = useState<Estado>(SITE_KEY ? 'cargando' : 'config');

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelado = false;

    cargarScript()
      .then((api) => {
        if (cancelado || !contenedor.current) return;
        setEstado('verificando');
        widgetId.current = api.render(contenedor.current, {
          sitekey: SITE_KEY,
          action: TURNSTILE_ACTION,
          language: 'es',
          theme: 'light',
          appearance: 'always',
          'refresh-expired': 'manual',
          callback: (token: string) => {
            setEstado('listo');
            onTokenRef.current(token);
          },
          'before-interactive-callback': () => setEstado('verificando'),
          'expired-callback': () => {
            setEstado('error');
            onTokenRef.current(null);
          },
          'timeout-callback': () => {
            setEstado('error');
            onTokenRef.current(null);
          },
          'error-callback': () => {
            setEstado('error');
            onTokenRef.current(null);
            return true;
          },
        });
      })
      .catch(() => {
        if (cancelado) return;
        setEstado('error');
        onTokenRef.current(null);
      });

    return () => {
      cancelado = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  const reiniciar = useCallback(() => {
    onTokenRef.current(null);
    if (!SITE_KEY) return;
    if (widgetId.current && window.turnstile) {
      setEstado('verificando');
      window.turnstile.reset(widgetId.current);
    }
  }, []);

  useImperativeHandle(ref, () => ({ reiniciar }), [reiniciar]);

  const mensaje = MENSAJES[estado];

  return (
    <div aria-busy={estado === 'cargando' || estado === 'verificando'}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-800">
          <ShieldCheck className="h-4 w-4 text-accent-600" aria-hidden />
          Verificación de seguridad
        </span>
        {SITE_KEY && (
          <button
            type="button"
            onClick={reiniciar}
            disabled={disabled || estado === 'cargando'}
            className="rounded-lg p-1.5 text-brand-500 transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
            aria-label="Repetir la verificación"
            title="Repetir la verificación"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        className={`flex min-h-[65px] items-center justify-center overflow-hidden rounded-lg border border-brand-200 bg-brand-50/60 ${
          disabled ? 'pointer-events-none opacity-60' : ''
        }`}
      >
        {estado === 'cargando' && <Loader2 className="h-5 w-5 animate-spin text-brand-400" aria-label="Cargando verificación" />}
        <div ref={contenedor} className={estado === 'cargando' || estado === 'config' ? 'hidden' : ''} />
      </div>

      {mensaje && (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {mensaje}
        </p>
      )}
    </div>
  );
}
