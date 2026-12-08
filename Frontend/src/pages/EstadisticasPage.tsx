import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, Download, FileText, Gauge, Medal, ThumbsUp, Users } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useCursos } from '../hooks/useCursos';
import { usePersistedState } from '../hooks/usePersistedState';
import { testsService } from '../services/tests.service';
import { estadisticasService } from '../services/estadisticas.service';
import { getErrorMessage } from '../services/api';
import { Button } from '../components/ui/Button';
import { Field, Select } from '../components/ui/Field';
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner, ValoracionBadge } from '../components/ui/Feedback';
import { StatCard } from '../components/ui/StatCard';
import { ChartTooltip } from '../components/ui/ChartTooltip';
import { descargarBlob, detectarTipoPrueba, formatTiempo, nombreCompleto } from '../utils/format';
import { storage } from '../utils/storage';
import {
  VALORACION_META,
  VALORACION_ORDEN,
  agruparDistribucion,
  normalizarValoracion,
} from '../utils/valoracion';
import type { ResumenCurso, SalaTest } from '../types';

const AXIS = { fontSize: 12, fill: '#7e708a' };

export default function EstadisticasPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const paramsAplicados = useRef(false);
  if (!paramsAplicados.current) {
    paramsAplicados.current = true;
    const cursoParam = params.get('curso');
    if (cursoParam) storage.set('tf_curso_sel', cursoParam);
  }
  const { cursos, loading: loadingCursos, error: errorCursos, reload: reloadCursos } = useCursos();
  const [cursoSel, setCursoSel] = usePersistedState('tf_curso_sel');

  const [salas, setSalas] = useState<SalaTest[]>([]);
  const [salaSel, setSalaSel] = useState(params.get('sala') ?? '');
  const [resumen, setResumen] = useState<ResumenCurso | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);

  useEffect(() => {
    if (loadingCursos || cursos.length === 0) return;
    if (!cursos.some((c) => String(c.idCurso) === cursoSel)) setCursoSel(String(cursos[0].idCurso));
  }, [cursos, loadingCursos, cursoSel, setCursoSel]);

  useEffect(() => {
    if (!cursoSel) return;
    let cancel = false;
    setSalas([]);
    void testsService
      .listarSalas(Number(cursoSel))
      .then((s) => {
        if (cancel) return;
        setSalas(s);
        setSalaSel((prev) => (prev && s.some((x) => String(x.idSala) === prev) ? prev : s[0] ? String(s[0].idSala) : ''));
      })
      .catch((e) => !cancel && setError(getErrorMessage(e, 'No se pudieron cargar las sesiones.')));
    return () => {
      cancel = true;
    };
  }, [cursoSel]);

  const cargarResumen = useCallback(async () => {
    if (!salaSel) {
      setResumen(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResumen(await estadisticasService.resumen(Number(salaSel)));
    } catch (e) {
      setResumen(null);
      setError(getErrorMessage(e, 'No se pudieron cargar las estadísticas.'));
    } finally {
      setLoading(false);
    }
  }, [salaSel]);

  useEffect(() => {
    void cargarResumen();
  }, [cargarResumen]);

  const salaActual = salas.find((s) => String(s.idSala) === salaSel) ?? null;
  const tipo = salaActual ? detectarTipoPrueba(salaActual.tipoTest?.nombre) : null;

  const descargarPdf = async () => {
    if (!salaSel) return;
    setDescargando(true);
    try {
      const { blob, nombre } = await estadisticasService.descargarPdf(Number(salaSel));
      descargarBlob(blob, nombre);
      toast.success('Reporte PDF descargado.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo descargar el reporte.'));
    } finally {
      setDescargando(false);
    }
  };

  /* Datos derivados para los gráficos */
  const datos = useMemo(() => {
    const detalles = (resumen?.detalles ?? []).filter((d) => d.vo2MaxCalculado !== null);
    const barras = detalles
      .map((d) => {
        const key = normalizarValoracion(d.valoracion);
        const nombre = d.estudiante?.nombre?.split(' ')[0] ?? '—';
        return {
          nombre: `${nombre} ${d.estudiante?.apellidos?.charAt(0) ?? ''}.`,
          nombreCompleto: nombreCompleto(d.estudiante),
          vo2: Number(d.vo2MaxCalculado),
          color: key ? VALORACION_META[key].color : '#9d91ae',
        };
      })
      .sort((a, b) => b.vo2 - a.vo2);

    const dist = agruparDistribucion(resumen?.distribucionValoracion ?? {});
    const total = Object.values(dist).reduce((a, b) => a + b, 0);
    const pie = VALORACION_ORDEN.map((k) => ({
      key: k,
      name: VALORACION_META[k].label,
      value: dist[k],
      color: VALORACION_META[k].color,
    }));
    const mejor = barras[0]?.vo2 ?? 0;
    const buenos = dist.EXCELENTE + dist.BUENO;
    return { barras, pie, total, mejor, pctBueno: total ? Math.round((buenos / total) * 100) : 0 };
  }, [resumen]);

  if (loadingCursos) return <Spinner />;
  if (errorCursos) return <ErrorBanner message={errorCursos} onRetry={reloadCursos} />;
  if (cursos.length === 0) {
    return (
      <>
        <PageHeader title="Estadísticas y reportes" />
        <Card>
          <EmptyState
            icon={<BarChart3 className="h-7 w-7" />}
            title="Aún no hay datos para analizar"
            description="Crea un curso, registra estudiantes y toma un test para ver estadísticas."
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

  const sinDatos = !loading && resumen && datos.barras.length === 0;

  return (
    <>
      <PageHeader title="Estadísticas y reportes" description="Rendimiento promedio y distribución de valoraciones por sesión de test." />

      {/* Selectores */}
      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Curso" htmlFor="es-curso">
            <Select id="es-curso" value={cursoSel} onChange={(e) => setCursoSel(e.target.value)}>
              {cursos.map((c) => (
                <option key={c.idCurso} value={c.idCurso}>
                  {c.nombre} · {c.gestion}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sesión de test" htmlFor="es-sala" hint={salas.length === 0 ? 'Este curso aún no tiene sesiones de test.' : undefined}>
            <Select id="es-sala" value={salaSel} onChange={(e) => setSalaSel(e.target.value)} disabled={salas.length === 0}>
              {salas.length === 0 && <option value="">Sin sesiones</option>}
              {salas.map((s) => (
                <option key={s.idSala} value={s.idSala}>
                  {s.titulo}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {salas.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Activity className="h-7 w-7" />}
            title="Sin sesiones de test"
            description="Crea una sesión en “Tomas de Test” para empezar a registrar resultados."
            action={
              <Link to="/tests" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                Ir a Tomas de Test
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Banner de reporte PDF */}
          <section className="relative overflow-hidden rounded-2xl bg-brand-900 p-5 text-white shadow-lg shadow-brand-900/20 sm:p-7">
            <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-accent-600/40 blur-3xl" aria-hidden />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent-200">
                  <FileText className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold">Reporte oficial de la sesión</h2>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-brand-300">
                    Genera el documento PDF con el promedio de VO₂ máx y el detalle por estudiante
                    {salaActual ? ` de “${salaActual.titulo}”.` : '.'}
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                variant="light"
                onClick={descargarPdf}
                loading={descargando}
                disabled={!salaSel}
                icon={<Download className="h-5 w-5" />}
                className="w-full md:w-auto"
              >
                {descargando ? 'Generando PDF…' : 'Descargar Reporte Oficial en PDF'}
              </Button>
            </div>
          </section>

          {error && <ErrorBanner message={error} onRetry={cargarResumen} />}

          {loading ? (
            <Spinner label="Calculando estadísticas…" />
          ) : sinDatos ? (
            <Card>
              <EmptyState
                icon={<BarChart3 className="h-7 w-7" />}
                title="Esta sesión aún no tiene resultados"
                description="Registra las métricas de los estudiantes para ver los gráficos."
                action={
                  <Link to="/tests" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                    Registrar pruebas
                  </Link>
                }
              />
            </Card>
          ) : (
            resumen && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Evaluados" value={resumen.totalEvaluados} caption={tipo === 'COOPER' ? 'Test de Cooper' : 'Test de Rockport'} icon={<Users className="h-5 w-5" />} />
                  <StatCard label="Promedio VO₂ máx" value={resumen.promedioVo2Max.toFixed(2)} caption="ml/kg/min" icon={<Gauge className="h-5 w-5" />} tone="bg-sky-50 text-sky-600" />
                  <StatCard label="Mejor marca" value={datos.mejor.toFixed(2)} caption={datos.barras[0]?.nombreCompleto} icon={<Medal className="h-5 w-5" />} tone="bg-amber-50 text-amber-600" />
                  <StatCard label="Bueno o superior" value={`${datos.pctBueno}%`} caption="del curso evaluado" icon={<ThumbsUp className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                  {/* Rendimiento por estudiante */}
                  <Card className="lg:col-span-2">
                    <h3 className="text-base font-bold text-brand-900">Rendimiento por estudiante</h3>
                    <p className="text-sm text-brand-500">VO₂ máx (ml/kg/min) · la línea marca el promedio del curso</p>
                    <div className="light-scroll mt-4 overflow-x-auto">
                      <div className="h-80" style={{ minWidth: Math.max(320, datos.barras.length * 52) }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={datos.barras} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ece7f4" vertical={false} />
                            <XAxis dataKey="nombre" tick={AXIS} tickLine={false} axisLine={{ stroke: '#ded7ea' }} interval={0} />
                            <YAxis tick={AXIS} tickLine={false} axisLine={false} />
                            <Tooltip content={<ChartTooltip unit="ml/kg/min" titleKey="nombreCompleto" />} cursor={{ fill: 'rgba(91,20,240,0.06)' }} />
                            <ReferenceLine
                              y={resumen.promedioVo2Max}
                              stroke="#301f4b"
                              strokeDasharray="5 4"
                              label={{ value: `Prom. ${resumen.promedioVo2Max.toFixed(1)}`, position: 'insideTopRight', fill: '#301f4b', fontSize: 11, fontWeight: 700 }}
                            />
                            <Bar dataKey="vo2" radius={[6, 6, 0, 0]} maxBarSize={38}>
                              {datos.barras.map((b, i) => (
                                <Cell key={i} fill={b.color} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </Card>

                  {/* Distribución de valoraciones */}
                  <Card>
                    <h3 className="text-base font-bold text-brand-900">Distribución de valoraciones</h3>
                    <p className="text-sm text-brand-500">Cantidad de estudiantes por nivel</p>
                    <div className="relative mx-auto mt-2 h-52 w-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={datos.pie.filter((p) => p.value > 0)}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={62}
                            outerRadius={92}
                            paddingAngle={datos.pie.filter((p) => p.value > 0).length > 1 ? 3 : 0}
                            stroke="none"
                          >
                            {datos.pie
                              .filter((p) => p.value > 0)
                              .map((p) => (
                                <Cell key={p.key} fill={p.color} />
                              ))}
                          </Pie>
                          <Tooltip content={<ChartTooltip unit="estudiantes" />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-extrabold text-brand-950">{datos.total}</span>
                        <span className="text-xs font-medium text-brand-500">evaluados</span>
                      </div>
                    </div>
                    <ul className="mt-4 space-y-2.5">
                      {datos.pie.map((p) => (
                        <li key={p.key} className="flex items-center gap-3 text-sm">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
                          <span className="flex-1 text-brand-700">{p.name}</span>
                          <span className="font-bold text-brand-900">{p.value}</span>
                          <span className="w-10 text-right text-xs text-brand-500">
                            {datos.total ? Math.round((p.value / datos.total) * 100) : 0}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>

                {/* Detalle */}
                <Card padded={false}>
                  <div className="border-b border-brand-100 p-5">
                    <h3 className="text-base font-bold text-brand-900">Detalle de resultados</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-600px text-left text-sm">
                      <thead>
                        <tr className="border-b border-brand-100 bg-brand-50/70 text-xs font-bold uppercase tracking-wider text-brand-500">
                          <th className="px-5 py-3">Estudiante</th>
                          <th className="px-4 py-3">{tipo === 'COOPER' ? 'Distancia' : 'Tiempo'}</th>
                          <th className="px-4 py-3">FC final</th>
                          <th className="px-4 py-3">VO₂ máx</th>
                          <th className="px-5 py-3">Valoración</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resumen.detalles.map((d, i) => (
                          <tr key={d.idParticipacion ?? i} className="border-b border-brand-100/70 last:border-0 odd:bg-white even:bg-brand-50/40">
                            <td className="px-5 py-3 font-semibold text-brand-900">{nombreCompleto(d.estudiante)}</td>
                            <td className="px-4 py-3 text-brand-600">
                              {d.distanciaMetros !== null ? `${d.distanciaMetros} m` : formatTiempo(d.tiempoSegundos)}
                            </td>
                            <td className="px-4 py-3 text-brand-600">
                              {d.frecuenciaCardiacaFinal !== null ? `${d.frecuenciaCardiacaFinal} ppm` : '—'}
                            </td>
                            <td className="px-4 py-3 font-bold text-brand-900">
                              {d.vo2MaxCalculado !== null ? d.vo2MaxCalculado.toFixed(2) : '—'}
                            </td>
                            <td className="px-5 py-3">
                              <ValoracionBadge valoracion={d.valoracion} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )
          )}
        </div>
      )}
    </>
  );
}
