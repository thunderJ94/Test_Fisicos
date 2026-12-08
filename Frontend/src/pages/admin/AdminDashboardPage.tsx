import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BookOpen, ClipboardCheck, GraduationCap, RefreshCw, UserCog } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { ChartTooltip } from '../../components/ui/ChartTooltip';
import { VALORACION_META, VALORACION_ORDEN, agruparDistribucion } from '../../utils/valoracion';
import type { EstadisticasGenerales } from '../../types';

export default function AdminDashboardPage() {
  const [data, setData] = useState<EstadisticasGenerales | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  /**
   * Siempre pide los datos al servidor (sin caché: el endpoint responde `no-store`). `silencioso` actualiza en segundo plano
   * sin mostrar el spinner, para que un curso eliminado por un profesor desaparezca del gráfico sin recargar la página.
   */
  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    setError(null);
    try {
      setData(await adminService.estadisticasGenerales());
    } catch (e) {
      if (!silencioso) setError(getErrorMessage(e, 'No se pudieron cargar las estadísticas generales.'));
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    const timer = window.setInterval(() => void cargar(true), 30_000);
    const alVolver = () => document.visibilityState === 'visible' && void cargar(true);
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', alVolver);
    };
  }, [cargar]);

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBanner message={error ?? 'Sin datos.'} onRetry={() => void cargar()} />;

  const t = data.totales;
  const dist = agruparDistribucion(data.distribucionValoracion);
  const pie = VALORACION_ORDEN.map((k) => ({ name: VALORACION_META[k].label, value: dist[k], color: VALORACION_META[k].color })).filter((d) => d.value > 0);

  return (
    <>
      <PageHeader
        title="Panel general"
        description="Rendimiento escolar de toda la institución (solo cursos activos)."
        actions={
          <Button variant="secondary" icon={<RefreshCw className="h-4 w-4" />} onClick={() => void cargar(true)}>
            Actualizar
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Profesores" value={t.profesores} icon={<UserCog className="h-5 w-5" />} />
        <StatCard label="Cursos" value={t.cursos} icon={<BookOpen className="h-5 w-5" />} tone="bg-sky-50 text-sky-600" />
        <StatCard label="Estudiantes" value={t.estudiantes} icon={<GraduationCap className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" />
        <StatCard label="Evaluaciones" value={t.evaluaciones} caption={`${t.salas} salas de test`} icon={<ClipboardCheck className="h-5 w-5" />} tone="bg-amber-50 text-amber-600" />
        <StatCard label="VO2 máx promedio" value={data.promedioVo2Max || '—'} caption="ml/kg/min" icon={<Activity className="h-5 w-5" />} tone="bg-rose-50 text-rose-600" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-base font-bold text-brand-900">Promedio de VO2 máx por curso</h2>
          {data.rendimientoPorCurso.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="Aún no hay evaluaciones" description="Cuando los profesores registren notas, verás aquí el rendimiento por curso." />
          ) : (
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.rendimientoPorCurso} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ede8f5" />
                  <XAxis dataKey="curso" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip unit="ml/kg/min" titleKey="curso" />} cursor={{ fill: 'rgba(91,20,240,0.06)' }} />
                  <Bar dataKey="promedioVo2Max" fill="#5b14f0" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-base font-bold text-brand-900">Valoración global</h2>
          {pie.length === 0 ? (
            <p className="mt-6 text-sm text-brand-500">Sin datos todavía.</p>
          ) : (
            <>
              <div className="mt-2 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={82} paddingAngle={3}>
                      {pie.map((p) => <Cell key={p.name} fill={p.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {pie.map((p) => (
                  <li key={p.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-brand-700"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span>
                    <span className="font-bold text-brand-900">{p.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      {data.rendimientoPorCurso.length > 0 && (
        <Card className="mt-6" padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-100 bg-brand-50 text-xs uppercase tracking-wide text-brand-500">
                <tr><th className="px-5 py-3">Curso</th><th className="px-5 py-3">Profesor</th><th className="px-5 py-3 text-right">Evaluaciones</th><th className="px-5 py-3 text-right">VO2 máx prom.</th></tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {data.rendimientoPorCurso.map((r) => (
                  <tr key={r.cursoId}>
                    <td className="px-5 py-3 font-semibold text-brand-900">{r.curso}</td>
                    <td className="px-5 py-3 text-brand-600">{r.profesor}</td>
                    <td className="px-5 py-3 text-right">{r.evaluaciones}</td>
                    <td className="px-5 py-3 text-right font-bold">{r.promedioVo2Max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
