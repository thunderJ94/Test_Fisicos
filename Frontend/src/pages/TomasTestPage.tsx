import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, BarChart3, CheckCircle2, Footprints, Plus, Save, Timer, Users } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useCursos } from '../hooks/useCursos';
import { usePersistedState } from '../hooks/usePersistedState';
import { estudiantesService } from '../services/estudiantes.service';
import { evaluarRestriccion } from '../utils/restricciones';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { testsService, TIPOS_TEST_DEFAULT } from '../services/tests.service';
import { getErrorMessage } from '../services/api';
import { Button } from '../components/ui/Button';
import { Field, Input, Select } from '../components/ui/Field';
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner, ValoracionBadge } from '../components/ui/Feedback';
import { calcularEdad, detectarTipoPrueba, formatTiempo, parseTiempo } from '../utils/format';
import type { Estudiante, Participacion, RegistroPrueba, SalaTest, TipoPrueba, TipoTest } from '../types';

const GRID_ROCKPORT = 'md:grid-cols-[minmax(0,1.5fr)_7.5rem_6.5rem_minmax(0,1.3fr)_7.5rem]';
const GRID_COOPER = 'md:grid-cols-[minmax(0,1.5fr)_9rem_minmax(0,1.3fr)_7.5rem]';

/* ───────────────────────── Fila de un estudiante ───────────────────────── */

interface FilaProps {
  estudiante: Estudiante;
  tipo: TipoPrueba;
  salaId: number;
  resultado?: Participacion;
  onRegistrar: (payload: RegistroPrueba) => Promise<void>;
}

function FilaEstudiante({ estudiante, tipo, salaId, resultado, onRegistrar }: FilaProps) {
  const [tiempo, setTiempo] = useState('');
  const [fc, setFc] = useState('');
  const [distancia, setDistancia] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendiente, setPendiente] = useState<RegistroPrueba | null>(null);

  const restriccion = evaluarRestriccion(estudiante, tipo);
  const impedido = restriccion.nivel === 'BLOQUEO';

  const bloqueada = !!resultado;
  const grid = tipo === 'ROCKPORT' ? GRID_ROCKPORT : GRID_COOPER;

  const registrar = async () => {
    setError(null);
    let payload: RegistroPrueba;

    if (tipo === 'ROCKPORT') {
      const seg = parseTiempo(tiempo);
      const fcNum = Number(fc);
      if (seg === null || seg < 180 || seg > 3600) return setError('Tiempo válido entre 3:00 y 60:00 (mm:ss).');
      if (!Number.isFinite(fcNum) || fcNum < 40 || fcNum > 220) return setError('Frecuencia cardíaca entre 40 y 220 ppm.');
      payload = {
        salaId,
        estudianteId: estudiante.idEstudiante,
        tipoPrueba: 'ROCKPORT',
        tiempoSegundos: seg,
        frecuenciaCardiacaFinal: Math.round(fcNum),
      };
    } else {
      const dist = Number(distancia.replace(',', '.'));
      if (!Number.isFinite(dist) || dist < 300 || dist > 5000) return setError('Distancia válida entre 300 y 5000 m.');
      payload = {
        salaId,
        estudianteId: estudiante.idEstudiante,
        tipoPrueba: 'COOPER',
        distanciaMetros: dist,
      };
    }

    if (restriccion.nivel === 'ADVERTENCIA') {
      setPendiente(payload);
      return;
    }
    await enviar(payload);
  };

  const enviar = async (payload: RegistroPrueba) => {
    setSaving(true);
    try {
      await onRegistrar(payload);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo registrar la prueba.'));
    } finally {
      setSaving(false);
    }
  };

  const edad = calcularEdad(estudiante.fechaNacimiento);
  const mostrado = {
    tiempo: bloqueada && resultado?.tiempoSegundos != null ? formatTiempo(resultado.tiempoSegundos) : tiempo,
    fc: bloqueada && resultado?.frecuenciaCardiacaFinal != null ? String(resultado.frecuenciaCardiacaFinal) : fc,
    distancia: bloqueada && resultado?.distanciaMetros != null ? String(resultado.distanciaMetros) : distancia,
  };

  return (
    <div className="border-b border-brand-100 px-4 py-4 last:border-0 odd:bg-white even:bg-brand-50/40 sm:px-5">
      <div className={`grid grid-cols-2 items-center gap-x-3 gap-y-3 md:gap-x-4 ${grid}`}>
        {/* Estudiante */}
        <div className="col-span-2 min-w-0 md:col-span-1">
          <p className="truncate font-semibold text-brand-900">
            {estudiante.nombre} {estudiante.apellidos}
          </p>
          <p className="text-xs text-brand-500">
            {estudiante.genero === 'F' ? 'F' : 'M'} · {edad ?? '—'} años · {estudiante.pesoKg.toFixed(1)} kg
          </p>
          {restriccion.nivel !== 'NINGUNA' && (
            <p
              role="alert"
              className={`mt-1.5 flex items-start gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                impedido ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {impedido ? 'No se puede evaluar: ' : 'Precaución: '}
              {restriccion.motivo}
            </p>
          )}
        </div>

        {/* Entradas */}
        {tipo === 'ROCKPORT' ? (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-brand-500 md:sr-only">Tiempo (mm:ss)</span>
              <Input
                placeholder="15:30"
                inputMode="numeric"
                value={mostrado.tiempo}
                onChange={(e) => setTiempo(e.target.value)}
                disabled={bloqueada || saving || impedido}
                aria-label={`Tiempo de ${estudiante.nombre}`}
                className="h-9"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-brand-500 md:sr-only">FC final (ppm)</span>
              <Input
                placeholder="130"
                inputMode="numeric"
                value={mostrado.fc}
                onChange={(e) => setFc(e.target.value)}
                disabled={bloqueada || saving || impedido}
                aria-label={`Frecuencia cardíaca de ${estudiante.nombre}`}
                className="h-9"
              />
            </label>
          </>
        ) : (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-brand-500 md:sr-only">Distancia (m)</span>
            <Input
              placeholder="2400"
              inputMode="decimal"
              value={mostrado.distancia}
              onChange={(e) => setDistancia(e.target.value)}
              disabled={bloqueada || saving || impedido}
              aria-label={`Distancia de ${estudiante.nombre}`}
              className="h-9"
            />
          </label>
        )}

        {/* Resultado calculado por el backend */}
        <div className="col-span-2 min-w-0 md:col-span-1" aria-live="polite">
          {resultado ? (
            <div className="animate-slide-up flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm font-bold text-brand-900">
                {resultado.vo2MaxCalculado !== null ? resultado.vo2MaxCalculado.toFixed(2) : '—'}
                <span className="ml-1 text-[11px] font-medium text-brand-500">VO₂ máx</span>
              </p>
              <ValoracionBadge valoracion={resultado.valoracion} />
            </div>
          ) : (
            <span className="text-xs text-brand-400">Pendiente</span>
          )}
        </div>

        {/* Acción */}
        <div className="col-span-2 md:col-span-1 md:justify-self-end">
          {bloqueada ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden /> Registrado
            </span>
          ) : (
            <Button size="sm" onClick={registrar} loading={saving} disabled={impedido} icon={<Save className="h-3.5 w-3.5" />} className="w-full md:w-auto">
              Registrar
            </Button>
          )}
        </div>
      </div>
      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={!!pendiente}
        title="Alumno con restricción médica"
        message={`${restriccion.motivo ?? ''} ¿Confirmas que ${estudiante.nombre} puede realizar esta prueba y deseas registrar el resultado?`}
        confirmLabel="Sí, registrar"
        onCancel={() => setPendiente(null)}
        onConfirm={() => {
          const p = pendiente;
          setPendiente(null);
          if (p) void enviar({ ...p, confirmarRiesgo: true });
        }}
      />
    </div>
  );
}

/* ─────────────────────────────── Página ─────────────────────────────── */

export default function TomasTestPage() {
  const toast = useToast();
  const { cursos, loading: loadingCursos, error: errorCursos, reload: reloadCursos } = useCursos();
  const [cursoSel, setCursoSel] = usePersistedState('tf_curso_sel');

  const [tipos, setTipos] = useState<TipoTest[]>(TIPOS_TEST_DEFAULT);
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [salas, setSalas] = useState<SalaTest[]>([]);
  const [salaSel, setSalaSel] = useState('');
  const [resultados, setResultados] = useState<Record<number, Participacion>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [mostrarNueva, setMostrarNueva] = useState(false);
  const [tipoNuevo, setTipoNuevo] = useState<TipoPrueba>('ROCKPORT');
  const [titulo, setTitulo] = useState('');
  const [creando, setCreando] = useState(false);

  useEffect(() => {
    void testsService.tipos().then(setTipos);
  }, []);

  useEffect(() => {
    if (loadingCursos || cursos.length === 0) return;
    if (!cursos.some((c) => String(c.idCurso) === cursoSel)) setCursoSel(String(cursos[0].idCurso));
  }, [cursos, loadingCursos, cursoSel, setCursoSel]);

  const cursoActual = useMemo(() => cursos.find((c) => String(c.idCurso) === cursoSel) ?? null, [cursos, cursoSel]);

  const cargarCurso = useCallback(
    async (seleccionarSala?: number) => {
      if (!cursoActual) return;
      setLoading(true);
      setError(null);
      try {
        const [est, sal] = await Promise.all([
          estudiantesService.listarPorCurso(cursoActual.idCurso),
          testsService.listarSalas(cursoActual.idCurso),
        ]);
        setEstudiantes(est);
        setSalas(sal);
        setSalaSel(seleccionarSala ? String(seleccionarSala) : '');
      } catch (e) {
        setError(getErrorMessage(e, 'No se pudo cargar la información del curso.'));
      } finally {
        setLoading(false);
      }
    },
    [cursoActual],
  );

  useEffect(() => {
    setResultados({});
    void cargarCurso();
  }, [cargarCurso]);

  const salaActual = useMemo(() => salas.find((s) => String(s.idSala) === salaSel) ?? null, [salas, salaSel]);
  const tipoActual: TipoPrueba | null = useMemo(() => {
    if (!salaActual) return null;
    const porId = tipos.find((t) => t.idTipoTest === salaActual.tipoTestId);
    return porId?.codigo ?? detectarTipoPrueba(salaActual.tipoTest?.nombre);
  }, [salaActual, tipos]);

  useEffect(() => {
    if (!salaActual) {
      setResultados({});
      return;
    }
    let cancel = false;
    void testsService.participacionesDeSala(salaActual.idSala).then((lista) => {
      if (cancel) return;
      const map: Record<number, Participacion> = {};
      lista.forEach((p) => {
        if (p.estudianteId !== undefined) map[Number(p.estudianteId)] = p;
      });
      setResultados(map);
    });
    return () => {
      cancel = true;
    };
  }, [salaActual]);

  const crearSala = async () => {
    if (!cursoActual) return;
    if (titulo.trim().length < 3) return toast.error('Escribe un título para la sesión (mínimo 3 caracteres).');
    const tipo = tipos.find((t) => t.codigo === tipoNuevo);
    if (!tipo) return toast.error('Tipo de prueba no disponible.');
    setCreando(true);
    try {
      const sala = await testsService.crearSala({
        titulo: titulo.trim(),
        cursoId: cursoActual.idCurso,
        tipoTestId: tipo.idTipoTest,
      });
      toast.success('Sesión de test creada.');
      setTitulo('');
      setMostrarNueva(false);
      await cargarCurso(sala.idSala);
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo crear la sesión.'));
    } finally {
      setCreando(false);
    }
  };

  const registrar = async (payload: RegistroPrueba) => {
    const p = await testsService.registrar(payload);
    setResultados((r) => ({ ...r, [payload.estudianteId]: p }));
    toast.success(
      p.vo2MaxCalculado !== null ? `Resultado calculado: VO₂ máx ${p.vo2MaxCalculado.toFixed(2)}` : 'Prueba registrada.',
    );
    p.insigniasNuevas?.forEach((i) => toast.success(`🏅 Nueva insignia: ${i.nombre}`));
  };

  if (loadingCursos) return <Spinner />;
  if (errorCursos) return <ErrorBanner message={errorCursos} onRetry={reloadCursos} />;
  if (cursos.length === 0) {
    return (
      <>
        <PageHeader title="Tomas de Test" />
        <Card>
          <EmptyState
            icon={<Activity className="h-7 w-7" />}
            title="Primero crea un curso"
            description="Los tests se aplican a los estudiantes de un curso."
            action={
              <Link to="/cursos" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                Ir a Cursos
              </Link>
            }
          />
        </Card>
      </>
    );
  }

  const registrados = estudiantes.filter((e) => resultados[e.idEstudiante]).length;
  const pct = estudiantes.length ? Math.round((registrados / estudiantes.length) * 100) : 0;
  const mostrandoNueva = mostrarNueva || salas.length === 0;

  return (
    <>
      <PageHeader title="Tomas de Test" description="Aplica pruebas Rockport o Cooper y obtén el VO₂ máx al instante." />

      {error && <ErrorBanner message={error} onRetry={() => cargarCurso()} />}

      {/* Paso 1 y 2: curso y sesión */}
      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="1 · Curso" htmlFor="tt-curso">
            <Select id="tt-curso" value={cursoSel} onChange={(e) => setCursoSel(e.target.value)}>
              {cursos.map((c) => (
                <option key={c.idCurso} value={c.idCurso}>
                  {c.nombre} · {c.gestion}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="2 · Sesión de test" htmlFor="tt-sala" hint={salas.length === 0 ? 'Aún no hay sesiones en este curso.' : undefined}>
            <div className="flex gap-2">
              <Select id="tt-sala" value={salaSel} onChange={(e) => setSalaSel(e.target.value)} disabled={salas.length === 0}>
                <option value="">Selecciona una sesión…</option>
                {salas.map((s) => (
                  <option key={s.idSala} value={s.idSala}>
                    {s.titulo} · {s.tipoTest?.nombre ?? tipos.find((t) => t.idTipoTest === s.tipoTestId)?.nombre ?? 'Test'}
                  </option>
                ))}
              </Select>
              {salas.length > 0 && (
                <Button variant="secondary" onClick={() => setMostrarNueva((v) => !v)} icon={<Plus className="h-4 w-4" />} className="hidden sm:inline-flex">
                  Nueva
                </Button>
              )}
            </div>
            {salas.length > 0 && (
              <button type="button" onClick={() => setMostrarNueva((v) => !v)} className="mt-2 text-xs font-semibold text-accent-700 hover:underline sm:hidden">
                {mostrarNueva ? 'Ocultar nueva sesión' : '+ Nueva sesión'}
              </button>
            )}
          </Field>
        </div>

        {mostrandoNueva && (
          <div className="animate-fade-in mt-5 rounded-xl border border-dashed border-accent-300 bg-accent-50/50 p-4 sm:p-5">
            <p className="mb-3 text-sm font-bold text-brand-900">Nueva sesión de test</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {tipos.map((t) => {
                const activo = tipoNuevo === t.codigo;
                const Icon = t.codigo === 'COOPER' ? Timer : Footprints;
                return (
                  <button
                    key={t.codigo}
                    type="button"
                    onClick={() => setTipoNuevo(t.codigo)}
                    aria-pressed={activo}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      activo ? 'border-accent-500 bg-white ring-2 ring-accent-500/20' : 'border-brand-200 bg-white hover:border-brand-300'
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${activo ? 'bg-accent-600 text-white' : 'bg-brand-100 text-brand-600'}`}>
                      <Icon className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-brand-900">{t.nombre}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-brand-500">{t.descripcion}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field label="Título de la sesión" htmlFor="tt-titulo" className="flex-1">
                <Input id="tt-titulo" placeholder="Ej: Evaluación inicial – 1er trimestre" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={150} />
              </Field>
              <Button onClick={crearSala} loading={creando} icon={<Plus className="h-4 w-4" />}>
                Crear sesión
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Paso 3: registro de métricas */}
      {loading ? (
        <Spinner />
      ) : !salaActual || !tipoActual ? (
        <Card>
          <EmptyState
            icon={<Activity className="h-7 w-7" />}
            title="Selecciona o crea una sesión"
            description="Luego podrás registrar las métricas de cada estudiante y ver su VO₂ máx calculado."
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="flex flex-col gap-4 border-b border-brand-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-brand-900">{salaActual.titulo}</h2>
              <p className="text-sm text-brand-500">
                {tipoActual === 'ROCKPORT' ? 'Test de Rockport · tiempo y frecuencia cardíaca' : 'Test de Cooper · distancia en 12 minutos'}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {tipoActual === 'COOPER' && (
                <Link
                  to={`/tests/cooper/${salaActual.idSala}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-900 px-4 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  <Timer className="h-4 w-4" aria-hidden /> Cronómetro en vivo
                </Link>
              )}
              <div className="min-w-44">
                <div className="mb-1 flex justify-between text-xs font-semibold text-brand-600">
                  <span>Progreso</span>
                  <span>
                    {registrados}/{estudiantes.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-accent-600 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <Link
                to={`/estadisticas?curso=${salaActual.cursoId}&sala=${salaActual.idSala}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-brand-200 bg-white px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50"
              >
                <BarChart3 className="h-4 w-4" aria-hidden /> Ver resultados
              </Link>
            </div>
          </div>

          {estudiantes.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title="Este curso no tiene estudiantes"
              description="Registra estudiantes para poder tomar el test."
              action={
                <Link to="/estudiantes" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                  Ir a Estudiantes
                </Link>
              }
            />
          ) : (
            <>
              <div
                className={`hidden gap-x-4 border-b border-brand-100 bg-brand-50/70 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-brand-500 md:grid ${
                  tipoActual === 'ROCKPORT' ? GRID_ROCKPORT : GRID_COOPER
                }`}
              >
                <span>Estudiante</span>
                {tipoActual === 'ROCKPORT' ? (
                  <>
                    <span>Tiempo (mm:ss)</span>
                    <span>FC final</span>
                  </>
                ) : (
                  <span>Distancia (m)</span>
                )}
                <span>Resultado</span>
                <span className="justify-self-end">Acción</span>
              </div>
              {estudiantes.map((e) => (
                <FilaEstudiante
                  key={`${salaActual.idSala}-${e.idEstudiante}`}
                  estudiante={e}
                  tipo={tipoActual}
                  salaId={salaActual.idSala}
                  resultado={resultados[e.idEstudiante]}
                  onRegistrar={registrar}
                />
              ))}
            </>
          )}
        </Card>
      )}
    </>
  );
}
