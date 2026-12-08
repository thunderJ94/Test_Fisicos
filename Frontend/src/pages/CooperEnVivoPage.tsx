import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Minus, Pause, Play, Plus, RotateCcw, Save, Volume2 } from 'lucide-react';
import { testsService } from '../services/tests.service';
import { estudiantesService } from '../services/estudiantes.service';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useCuentaRegresiva } from '../hooks/useCuentaRegresiva';
import { usePersistedState } from '../hooks/usePersistedState';
import { prepararAudio, pitido, vibrar } from '../utils/sonido';
import { evaluarRestriccion } from '../utils/restricciones';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Card, ErrorBanner, Spinner, ValoracionBadge } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { Estudiante, Participacion, SalaTest } from '../types';

const DURACION_SEG = 12 * 60;
const DIST_MIN = 300;
const DIST_MAX = 5000;

const mmss = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

type WakeLockSentinelLike = { release: () => Promise<void> };

/** Test de Cooper en cancha: cuenta regresiva de 12 min + conteo de vueltas por estudiante. Pensado para tablet/celular. */
export default function CooperEnVivoPage() {
  const { salaId } = useParams();
  const toast = useToast();

  const [sala, setSala] = useState<SalaTest | null>(null);
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [guardados, setGuardados] = useState<Record<number, Participacion>>({});
  const [vueltas, setVueltas] = useState<Record<number, number>>({});
  const [extra, setExtra] = useState<Record<number, string>>({});
  const [pista, setPista] = usePersistedState('tf_cooper_pista', '400');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState<Set<number>>(new Set());
  const [errores, setErrores] = useState<Record<number, string>>({});
  const [confirmar, setConfirmar] = useState<Estudiante[] | null>(null);
  const wakeLock = useRef<WakeLockSentinelLike | null>(null);

  const reloj = useCuentaRegresiva(DURACION_SEG, {
    onSegundo: (s) => {
      if (s === 60) pitido(660, 300);
      if (s <= 3 && s > 0) pitido(880, 120);
    },
    onTerminar: () => {
      pitido(1200, 900);
      vibrar([400, 150, 400, 150, 800]);
    },
  });
  const { estado } = reloj;

  /* ── Carga de sala, alumnos y resultados ya guardados ── */
  const cargar = useCallback(async () => {
    const id = Number(salaId);
    if (!Number.isInteger(id)) {
      setError('Sala no válida.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const s = await testsService.obtenerSala(id);
      const [est, prev] = await Promise.all([
        estudiantesService.listarPorCurso(s.cursoId),
        testsService.participacionesDeSala(id),
      ]);
      setSala(s);
      setEstudiantes(est);
      const map: Record<number, Participacion> = {};
      prev.forEach((p) => p.estudianteId !== undefined && (map[Number(p.estudianteId)] = p));
      setGuardados(map);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo cargar la sala.'));
    } finally {
      setLoading(false);
    }
  }, [salaId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  /* ── Pantalla encendida mientras corre (Wake Lock) ── */
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } };
    const pedir = async () => {
      try {
        wakeLock.current = (await nav.wakeLock?.request('screen')) ?? null;
      } catch {
        /* no soportado o denegado */
      }
    };
    const soltar = () => {
      void wakeLock.current?.release().catch(() => undefined);
      wakeLock.current = null;
    };
    if (estado === 'corriendo') {
      void pedir();
      const onVisible = () => document.visibilityState === 'visible' && !wakeLock.current && void pedir();
      document.addEventListener('visibilitychange', onVisible);
      return () => {
        document.removeEventListener('visibilitychange', onVisible);
        soltar();
      };
    }
    return undefined;
  }, [estado]);

  const pistaM = Number(pista.replace(',', '.'));
  const pistaValida = Number.isFinite(pistaM) && pistaM >= 50 && pistaM <= 1000;

  const distancia = useCallback(
    (id: number) => Math.round(((vueltas[id] ?? 0) * (pistaValida ? pistaM : 0) + (Number((extra[id] ?? '').replace(',', '.')) || 0)) * 10) / 10,
    [vueltas, extra, pistaM, pistaValida],
  );

  const sumar = (id: number, delta: number) => {
    if (estado === 'inactivo') return;
    setVueltas((v) => ({ ...v, [id]: Math.max(0, (v[id] ?? 0) + delta) }));
    vibrar(15);
  };

  /* ── Guardado ── */
  const guardarUno = useCallback(
    async (e: Estudiante, confirmarRiesgo: boolean) => {
      const dist = distancia(e.idEstudiante);
      if (dist < DIST_MIN || dist > DIST_MAX) {
        setErrores((x) => ({ ...x, [e.idEstudiante]: `Distancia válida entre ${DIST_MIN} y ${DIST_MAX} m.` }));
        return false;
      }
      setErrores((x) => ({ ...x, [e.idEstudiante]: '' }));
      setGuardando((g) => new Set(g).add(e.idEstudiante));
      try {
        const p = await testsService.registrar({
          salaId: Number(salaId),
          estudianteId: e.idEstudiante,
          tipoPrueba: 'COOPER',
          distanciaMetros: dist,
          ...(confirmarRiesgo ? { confirmarRiesgo: true } : {}),
        });
        setGuardados((g) => ({ ...g, [e.idEstudiante]: p }));
        p.insigniasNuevas?.forEach((i) => toast.success(`🏅 ${e.nombre}: ${i.nombre}`));
        return true;
      } catch (err) {
        setErrores((x) => ({ ...x, [e.idEstudiante]: getErrorMessage(err, 'No se pudo guardar.') }));
        return false;
      } finally {
        setGuardando((g) => {
          const n = new Set(g);
          n.delete(e.idEstudiante);
          return n;
        });
      }
    },
    [distancia, salaId, toast],
  );

  const pedirGuardar = (lista: Estudiante[]) => {
    const conAdvertencia = lista.filter((e) => evaluarRestriccion(e, 'COOPER').nivel === 'ADVERTENCIA');
    if (conAdvertencia.length > 0) setConfirmar(lista);
    else void ejecutar(lista, false);
  };

  const ejecutar = async (lista: Estudiante[], confirmarRiesgo: boolean) => {
    let ok = 0;
    for (const e of lista) if (await guardarUno(e, confirmarRiesgo)) ok++;
    if (ok > 0) toast.success(ok === 1 ? 'Resultado guardado.' : `${ok} resultados guardados.`);
  };

  const pendientes = useMemo(
    () =>
      estudiantes.filter(
        (e) => !guardados[e.idEstudiante] && evaluarRestriccion(e, 'COOPER').nivel !== 'BLOQUEO' && distancia(e.idEstudiante) >= DIST_MIN,
      ),
    [estudiantes, guardados, distancia],
  );

  /* ── Render ── */
  if (loading) return <Spinner />;
  if (error || !sala) return <ErrorBanner message={error ?? 'Sala no encontrada.'} onRetry={() => void cargar()} />;
  if (!(sala.tipoTest?.nombre ?? '').toLowerCase().includes('cooper')) {
    return <ErrorBanner message="Esta sala no es de tipo Test de Cooper." />;
  }

  const corriendo = estado === 'corriendo';
  const terminado = estado === 'terminado';
  const colorReloj = terminado ? 'text-rose-400' : reloj.restanteMs <= 60_000 && corriendo ? 'text-amber-300' : 'text-white';
  const progreso = 1 - reloj.restanteMs / (DURACION_SEG * 1000);

  return (
    <>
      <Link to="/tests" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Volver a Tomas de Test
      </Link>

      {/* Cronómetro: queda fijo bajo la barra superior para verlo mientras se cuentan vueltas */}
      <section className="sticky top-16 z-10 -mx-4 mb-6 bg-brand-900 px-4 py-5 shadow-lg sm:mx-0 sm:rounded-2xl sm:px-6" aria-label="Cronómetro">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div className="text-center sm:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-300">{sala.titulo}</p>
            <p
              className={`font-mono text-6xl font-extrabold tabular-nums leading-none sm:text-7xl ${colorReloj}`}
              role="timer"
              aria-live="off"
            >
              {mmss(reloj.restanteMs)}
            </p>
            <p className="mt-1 text-sm font-semibold text-brand-300">
              {estado === 'inactivo' && 'Test de Cooper · 12 minutos'}
              {corriendo && 'Corriendo…'}
              {estado === 'pausado' && 'En pausa'}
              {terminado && '¡Tiempo! Anota los metros extra y guarda'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {(estado === 'inactivo' || estado === 'pausado') && (
              <Button
                size="lg"
                variant="light"
                className="h-14 min-w-36 text-lg"
                icon={<Play className="h-6 w-6" />}
                onClick={() => {
                  prepararAudio();
                  pitido(880, 400);
                  reloj.iniciar();
                }}
              >
                {estado === 'pausado' ? 'Continuar' : 'Iniciar'}
              </Button>
            )}
            {corriendo && (
              <Button size="lg" variant="light" className="h-14 min-w-36 text-lg" icon={<Pause className="h-6 w-6" />} onClick={reloj.pausar}>
                Pausar
              </Button>
            )}
            {estado !== 'inactivo' && (
              <Button
                size="lg"
                variant="ghost"
                className="h-14 text-brand-200 hover:bg-white/10 hover:text-white"
                icon={<RotateCcw className="h-5 w-5" />}
                onClick={() => {
                  if (!corriendo || window.confirm('¿Reiniciar el cronómetro? Se mantienen las vueltas contadas.')) reloj.reiniciar();
                }}
              >
                Reiniciar
              </Button>
            )}
          </div>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
          <div className="h-full rounded-full bg-accent-400 transition-[width] duration-200" style={{ width: `${Math.min(100, progreso * 100)}%` }} />
        </div>
      </section>

      {/* Configuración de pista */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-brand-800">Metros por vuelta</span>
            <Input inputMode="decimal" value={pista} onChange={(e) => setPista(e.target.value)} className="h-12 w-32 text-lg" disabled={corriendo} aria-invalid={!pistaValida} />
          </label>
          <p className="flex-1 text-sm text-brand-500">
            Toca <strong>+1 vuelta</strong> cada vez que un estudiante cruce la meta. Al terminar, suma los metros extra de la última vuelta incompleta.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-brand-400"><Volume2 className="h-4 w-4" aria-hidden /> Aviso sonoro al minuto final y en los últimos 3 s</p>
        </div>
        {!pistaValida && <p className="mt-2 text-xs font-medium text-rose-600">Indica un largo de vuelta entre 50 y 1000 m.</p>}
      </Card>

      {/* Estudiantes */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-brand-900">
          Estudiantes <span className="text-sm font-medium text-brand-500">· {Object.keys(guardados).length}/{estudiantes.length} guardados</span>
        </h2>
        <Button icon={<Save className="h-4 w-4" />} disabled={pendientes.length === 0 || guardando.size > 0} onClick={() => pedirGuardar(pendientes)}>
          Guardar todos ({pendientes.length})
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {estudiantes.map((e) => {
          const guardado = guardados[e.idEstudiante];
          const restr = evaluarRestriccion(e, 'COOPER');
          const impedido = restr.nivel === 'BLOQUEO';
          const n = vueltas[e.idEstudiante] ?? 0;
          const dist = distancia(e.idEstudiante);
          const ocupado = guardando.has(e.idEstudiante);
          return (
            <article
              key={e.idEstudiante}
              className={`rounded-2xl border bg-white p-4 shadow-sm ${guardado ? 'border-emerald-200' : impedido ? 'border-rose-200 bg-rose-50/40' : 'border-brand-100'}`}
            >
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-brand-900">{e.nombre} {e.apellidos}</p>
                  <p className="text-xs text-brand-500">{e.genero === 'F' ? 'F' : 'M'} · {Number(e.pesoKg).toFixed(1)} kg</p>
                </div>
                {guardado && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Guardado" />}
              </header>

              {restr.nivel !== 'NINGUNA' && (
                <p role="alert" className={`mt-2 flex items-start gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold ${impedido ? 'bg-rose-100 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {impedido ? 'No participa: ' : 'Precaución: '}{restr.motivo}
                </p>
              )}

              {guardado ? (
                <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-center">
                  <p className="text-2xl font-extrabold text-brand-900">{guardado.distanciaMetros} m</p>
                  <p className="mt-1 text-sm text-brand-600">VO₂ máx {guardado.vo2MaxCalculado?.toFixed(2) ?? '—'}</p>
                  <div className="mt-1.5 flex justify-center"><ValoracionBadge valoracion={guardado.valoracion} /></div>
                </div>
              ) : impedido ? null : (
                <>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => sumar(e.idEstudiante, -1)}
                      disabled={estado === 'inactivo' || n === 0}
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-200 text-brand-600 active:bg-brand-100 disabled:opacity-30"
                      aria-label={`Quitar una vuelta a ${e.nombre}`}
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                    <div className="text-center">
                      <p className="text-5xl font-extrabold tabular-nums leading-none text-brand-950">{n}</p>
                      <p className="mt-1 text-xs font-semibold text-brand-500">vueltas</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sumar(e.idEstudiante, 1)}
                      disabled={estado === 'inactivo' || !pistaValida}
                      className="flex h-16 min-w-24 items-center justify-center gap-1 rounded-2xl bg-accent-600 px-4 text-base font-bold text-white shadow-md shadow-accent-600/30 active:scale-95 active:bg-accent-700 disabled:bg-brand-200 disabled:shadow-none"
                      aria-label={`Sumar una vuelta a ${e.nombre}`}
                    >
                      <Plus className="h-5 w-5" /> 1
                    </button>
                  </div>

                  <div className="mt-4 flex items-end gap-3">
                    <label className="block flex-1">
                      <span className="mb-1 block text-xs font-semibold text-brand-500">Metros extra</span>
                      <Input
                        inputMode="decimal"
                        placeholder="0"
                        value={extra[e.idEstudiante] ?? ''}
                        onChange={(ev) => setExtra((x) => ({ ...x, [e.idEstudiante]: ev.target.value }))}
                        className="h-11"
                        disabled={ocupado || estado === 'inactivo'}
                      />
                    </label>
                    <div className="pb-1 text-right">
                      <p className="text-xs font-semibold text-brand-500">Total</p>
                      <p className="text-xl font-extrabold text-brand-900">{dist} m</p>
                    </div>
                  </div>

                  <Button className="mt-3 h-11 w-full" onClick={() => pedirGuardar([e])} loading={ocupado} disabled={dist < DIST_MIN} icon={<Save className="h-4 w-4" />}>
                    Guardar resultado
                  </Button>
                </>
              )}
              {errores[e.idEstudiante] && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{errores[e.idEstudiante]}</p>}
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={!!confirmar}
        title="Estudiantes con restricción médica"
        message={`Se guardarán resultados de alumnos con restricciones físicas registradas (${(confirmar ?? []).filter((e) => evaluarRestriccion(e, 'COOPER').nivel === 'ADVERTENCIA').map((e) => e.nombre).join(', ')}). ¿Confirmas que pudieron realizar la prueba?`}
        confirmLabel="Sí, guardar"
        onCancel={() => setConfirmar(null)}
        onConfirm={() => {
          const lista = confirmar ?? [];
          setConfirmar(null);
          void ejecutar(lista, true);
        }}
      />
    </>
  );
}
