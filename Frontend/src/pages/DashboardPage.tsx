import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowRight, BookOpen, ClipboardList, Gauge, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cursosService } from '../services/cursos.service';
import { estudiantesService } from '../services/estudiantes.service';
import { testsService } from '../services/tests.service';
import { estadisticasService } from '../services/estadisticas.service';
import { getErrorMessage } from '../services/api';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../components/ui/Feedback';
import { StatCard } from '../components/ui/StatCard';
import { ChartTooltip } from '../components/ui/ChartTooltip';
import { formatFecha } from '../utils/format';
import { VALORACION_META, VALORACION_ORDEN, agruparDistribucion } from '../utils/valoracion';
import type { ResumenCurso, SalaTest } from '../types';

interface SalaConCurso extends SalaTest {
  cursoNombre: string;
}

interface DashboardData {
  cursos: { id: number; nombre: string; estudiantes: number }[];
  salas: SalaConCurso[];
  resumenes: { sala: SalaConCurso; resumen: ResumenCurso }[];
}

const AXIS = { fontSize: 12, fill: '#7e708a' };
const MAX_RESUMENES = 10;

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const cursos = await cursosService.listar(user.id, user.rol);
      const porCurso = await Promise.all(
        cursos.map(async (c) => {
          const [est, sal] = await Promise.allSettled([
            estudiantesService.listarPorCurso(c.idCurso),
            testsService.listarSalas(c.idCurso),
          ]);
          return {
            curso: { id: c.idCurso, nombre: c.nombre, estudiantes: est.status === 'fulfilled' ? est.value.length : 0 },
            salas: (sal.status === 'fulfilled' ? sal.value : []).map((s) => ({ ...s, cursoNombre: c.nombre })),
          };
        }),
      );

      const salas = porCurso
        .flatMap((p) => p.salas)
        .sort((a, b) => new Date(a.fechaCreacion ?? 0).getTime() - new Date(b.fechaCreacion ?? 0).getTime());

      const recientes = salas.slice(-MAX_RESUMENES);
      const res = await Promise.allSettled(recientes.map((s) => estadisticasService.resumen(s.idSala)));
      const resumenes = res.flatMap((r, i) => (r.status === 'fulfilled' ? [{ sala: recientes[i], resumen: r.value }] : []));

      setData({ cursos: porCurso.map((p) => p.curso), salas, resumenes });
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo cargar el panel.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const calc = useMemo(() => {
    if (!data) return null;
    const conDatos = data.resumenes.filter((r) => r.resumen.totalEvaluados > 0);
    const evaluados = conDatos.reduce((a, r) => a + r.resumen.totalEvaluados, 0);
    const promedio = evaluados
      ? conDatos.reduce((a, r) => a + r.resumen.promedioVo2Max * r.resumen.totalEvaluados, 0) / evaluados
      : 0;

    const serie = conDatos.map((r) => ({ nombre: r.sala.titulo, vo2: r.resumen.promedioVo2Max }));

    const dist = { EXCELENTE: 0, BUENO: 0, REGULAR: 0, DEFICIENTE: 0 };
    conDatos.forEach((r) => {
      const g = agruparDistribucion(r.resumen.distribucionValoracion);
      VALORACION_ORDEN.forEach((k) => (dist[k] += g[k]));
    });
    const pie = VALORACION_ORDEN.map((k) => ({
      key: k,
      name: VALORACION_META[k].label,
      value: dist[k],
      color: VALORACION_META[k].color,
    }));
    const totalPie = pie.reduce((a, p) => a + p.value, 0);

    return {
      totalEstudiantes: data.cursos.reduce((a, c) => a + c.estudiantes, 0),
      promedio,
      evaluados,
      serie,
      pie,
      totalPie,
      maxEst: Math.max(1, ...data.cursos.map((c) => c.estudiantes)),
    };
  }, [data]);

  if (loading) return <Spinner label="Preparando tu panel…" />;
  if (error) return <ErrorBanner message={error} onRetry={cargar} />;
  if (!data || !calc) return null;

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  const primerNombre = user?.nombre.split(' ')[0] ?? '';
  const recientes = [...data.salas].reverse().slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" description={`${saludo}, ${primerNombre}. Así van los test físicos de tus cursos.`} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Cursos activos" value={data.cursos.length} caption="a tu cargo" icon={<BookOpen className="h-5 w-5" />} />
        <StatCard label="Estudiantes" value={calc.totalEstudiantes} caption="registrados" icon={<Users className="h-5 w-5" />} tone="bg-sky-50 text-sky-600" />
        <StatCard label="Sesiones de test" value={data.salas.length} caption="activas" icon={<ClipboardList className="h-5 w-5" />} tone="bg-amber-50 text-amber-600" />
        <StatCard
          label="VO₂ máx promedio"
          value={calc.evaluados ? calc.promedio.toFixed(1) : '—'}
          caption={calc.evaluados ? `${calc.evaluados} evaluaciones` : 'sin evaluaciones'}
          icon={<Gauge className="h-5 w-5" />}
          tone="bg-emerald-50 text-emerald-600"
          color="#0f9d78"
          spark={calc.serie.map((s) => s.vo2)}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-base font-bold text-brand-900">Evolución del rendimiento</h2>
          <p className="text-sm text-brand-500">VO₂ máx promedio por sesión de test</p>
          {calc.serie.length === 0 ? (
            <EmptyState icon={<Activity className="h-7 w-7" />} title="Sin resultados todavía" description="Cuando registres pruebas, verás aquí la evolución del curso." />
          ) : (
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={calc.serie} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5b14f0" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#5b14f0" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ece7f4" vertical={false} />
                  <XAxis dataKey="nombre" tick={AXIS} tickLine={false} axisLine={{ stroke: '#ded7ea' }} interval="preserveStartEnd" />
                  <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                  <Tooltip content={<ChartTooltip unit="ml/kg/min" />} />
                  <Area type="monotone" dataKey="vo2" stroke="#5b14f0" strokeWidth={2.5} fill="url(#dash-area)" dot={{ r: 3.5, fill: '#5b14f0', strokeWidth: 0 }} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-base font-bold text-brand-900">Valoraciones</h2>
          <p className="text-sm text-brand-500">Distribución general de estudiantes</p>
          {calc.totalPie === 0 ? (
            <EmptyState icon={<Gauge className="h-7 w-7" />} title="Sin datos" />
          ) : (
            <>
              <div className="relative mx-auto mt-2 h-48 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={calc.pie.filter((p) => p.value > 0)} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} stroke="none">
                      {calc.pie
                        .filter((p) => p.value > 0)
                        .map((p) => (
                          <Cell key={p.key} fill={p.color} />
                        ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip unit="estudiantes" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-brand-950">{calc.totalPie}</span>
                  <span className="text-xs text-brand-500">resultados</span>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {calc.pie.map((p) => (
                  <li key={p.key} className="flex items-center gap-3 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
                    <span className="flex-1 text-brand-700">{p.name}</span>
                    <span className="font-bold text-brand-900">{p.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-bold text-brand-900">Estudiantes por curso</h2>
          <p className="mb-4 text-sm text-brand-500">Distribución de tu matrícula</p>
          {data.cursos.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-7 w-7" />}
              title="Aún no tienes cursos"
              action={
                <Link to="/cursos" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                  Crear curso
                </Link>
              }
            />
          ) : (
            <ul className="space-y-4">
              {data.cursos.map((c) => (
                <li key={c.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-brand-800">{c.nombre}</span>
                    <span className="font-bold text-brand-900">{c.estudiantes}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-brand-100">
                    <div className="h-full rounded-full bg-accent-600" style={{ width: `${(c.estudiantes / calc.maxEst) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-brand-900">Sesiones recientes</h2>
              <p className="text-sm text-brand-500">Últimas tomas de test</p>
            </div>
            <Link to="/tests" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-700 hover:underline">
              Ir a tests <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          {recientes.length === 0 ? (
            <EmptyState icon={<ClipboardList className="h-7 w-7" />} title="Sin sesiones" description="Crea una en “Tomas de Test”." />
          ) : (
            <ul className="divide-y divide-brand-100">
              {recientes.map((s) => (
                <li key={s.idSala}>
                  <Link
                    to={`/estadisticas?curso=${s.cursoId}&sala=${s.idSala}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-brand-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                      <Activity className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-brand-900">{s.titulo}</span>
                      <span className="block truncate text-xs text-brand-500">
                        {s.cursoNombre} · {formatFecha(s.fechaCreacion)}
                      </span>
                    </span>
                    <Badge className="bg-brand-100 text-brand-700 ring-brand-200">{s.tipoTest?.nombre ?? 'Test'}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
