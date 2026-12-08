import { useCallback, useEffect, useState } from 'react';
import { Activity, Download, Medal, TrendingUp } from 'lucide-react';
import { consultasService } from '../services/consultas.service';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner, ValoracionBadge } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { StatCard } from '../components/ui/StatCard';
import { InsigniasGrid } from '../components/insignias/InsigniaBadge';
import { descargarBlob, formatFecha, formatTiempo } from '../utils/format';
import type { MisCalificaciones } from '../types';

/** Vista de consultas (rol ESTUDIANTE): solo ve sus propias calificaciones. */
export default function ConsultasPage() {
  const toast = useToast();
  const [data, setData] = useState<MisCalificaciones | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await consultasService.misCalificaciones());
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron cargar tus calificaciones.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const descargar = async () => {
    setDescargando(true);
    try {
      const { blob, nombre } = await consultasService.descargarMiPdf();
      descargarBlob(blob, nombre);
      toast.success('Reporte descargado.');
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo descargar el reporte.'));
    } finally {
      setDescargando(false);
    }
  };

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBanner message={error ?? 'Sin datos.'} onRetry={() => void cargar()} />;

  const { estudiante, resumen, calificaciones, insignias } = data;

  return (
    <>
      <PageHeader
        title={`Hola, ${estudiante.nombre}`}
        description={`${estudiante.curso ?? 'Sin curso'}${estudiante.gestion ? ` · ${estudiante.gestion}` : ''}`}
        actions={
          <Button icon={<Download className="h-4 w-4" />} onClick={() => void descargar()} loading={descargando} disabled={calificaciones.length === 0}>
            Descargar mi reporte PDF
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pruebas realizadas" value={resumen.totalTests} icon={<Activity className="h-5 w-5" />} />
        <StatCard label="Mejor VO2 máx" value={resumen.mejorVo2Max ?? '—'} caption="ml/kg/min" icon={<TrendingUp className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" />
        <StatCard label="Última valoración" value={resumen.ultimaValoracion ?? '—'} icon={<Medal className="h-5 w-5" />} tone="bg-amber-50 text-amber-600" />
      </div>

      <Card className="mt-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-900"><Medal className="h-5 w-5 text-amber-500" aria-hidden /> Mis insignias</h2>
        <InsigniasGrid insignias={insignias ?? []} vacio="Aún no tienes insignias: ¡completa pruebas para ganarlas!" />
      </Card>

      <Card className="mt-6" padded={false}>
        <div className="border-b border-brand-100 px-5 py-4">
          <h2 className="text-base font-bold text-brand-900">Mis calificaciones</h2>
        </div>
        {calificaciones.length === 0 ? (
          <EmptyState icon={<Activity className="h-6 w-6" />} title="Todavía no tienes pruebas registradas" description="Cuando tu profesor registre tus resultados aparecerán aquí." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-brand-500">
                <tr>
                  <th className="px-5 py-3">Fecha</th><th className="px-5 py-3">Prueba</th><th className="px-5 py-3">Marca</th>
                  <th className="px-5 py-3 text-right">FC final</th><th className="px-5 py-3 text-right">VO2 máx</th><th className="px-5 py-3">Valoración</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {calificaciones.map((c) => (
                  <tr key={c.idParticipacion}>
                    <td className="whitespace-nowrap px-5 py-3 text-brand-600">{formatFecha(c.fecha)}</td>
                    <td className="px-5 py-3"><p className="font-semibold text-brand-900">{c.tipoTest}</p><p className="text-xs text-brand-500">{c.sala}</p></td>
                    <td className="px-5 py-3">{c.distanciaMetros !== null ? `${c.distanciaMetros} m` : formatTiempo(c.tiempoSegundos)}</td>
                    <td className="px-5 py-3 text-right">{c.frecuenciaCardiacaFinal ?? '—'}</td>
                    <td className="px-5 py-3 text-right font-bold">{c.vo2MaxCalculado ?? '—'}</td>
                    <td className="px-5 py-3"><ValoracionBadge valoracion={c.valoracion} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
