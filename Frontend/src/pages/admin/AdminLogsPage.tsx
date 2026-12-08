import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { describirNavegador } from '../../utils/navegador';
import type { LogAcceso, LogsPagina } from '../../types';

const EVENTOS: Record<LogAcceso['evento'], { label: string; clase: string }> = {
  INGRESO: { label: 'Ingreso', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  SALIDA: { label: 'Salida', clase: 'bg-brand-100 text-brand-600 ring-brand-200' },
  REGISTRO: { label: 'Registro', clase: 'bg-sky-50 text-sky-700 ring-sky-200' },
  INTENTO_FALLIDO: { label: 'Intento fallido', clase: 'bg-rose-50 text-rose-700 ring-rose-200' },
  CUENTA_BLOQUEADA: { label: 'Cuenta bloqueada', clase: 'bg-amber-50 text-amber-700 ring-amber-200' },
  SOLICITUD_RECUPERACION: { label: 'Solicitud de recuperación', clase: 'bg-sky-50 text-sky-700 ring-sky-200' },
  PASSWORD_RESTABLECIDA_ADMIN: { label: 'Clave restablecida (admin)', clase: 'bg-accent-50 text-accent-700 ring-accent-200' },
  SOLICITUD_RECHAZADA: { label: 'Solicitud rechazada', clase: 'bg-brand-100 text-brand-600 ring-brand-200' },
  PASSWORD_CAMBIADA: { label: 'Contraseña cambiada', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  CUENTA_ESTUDIANTE_CREADA: { label: 'Usuario de estudiante creado', clase: 'bg-sky-50 text-sky-700 ring-sky-200' },
  PASSWORD_ESTUDIANTE_RESTABLECIDA: { label: 'Clave de estudiante restablecida', clase: 'bg-accent-50 text-accent-700 ring-accent-200' },
};

const TAMANO = 25;

const formatoFecha = (iso: string) =>
  new Date(iso).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'medium' });

export default function AdminLogsPage() {
  const [datos, setDatos] = useState<LogsPagina | null>(null);
  const [evento, setEvento] = useState('');
  const [usuario, setUsuario] = useState('');
  const [orden, setOrden] = useState<'DESC' | 'ASC'>('DESC');
  const [pagina, setPagina] = useState(1);
  const [borrador, setBorrador] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const peticion = useRef(0);

  const cargar = useCallback(async () => {
    const id = ++peticion.current;
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listarLogs({
        evento: evento || undefined,
        usuario: usuario || undefined,
        orden,
        pagina,
        tamano: TAMANO,
      });
      if (id !== peticion.current) return;
      setDatos(res);
      if (res.items.length === 0 && res.total > 0 && pagina > res.totalPaginas) setPagina(res.totalPaginas);
    } catch (e) {
      if (id !== peticion.current) return;
      setError(getErrorMessage(e, 'No se pudieron cargar los registros de acceso.'));
    } finally {
      if (id === peticion.current) setLoading(false);
    }
  }, [evento, usuario, orden, pagina]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const aplicarUsuario = () => {
    setPagina(1);
    setUsuario(borrador.trim());
  };

  const items = datos?.items ?? [];
  const totalPaginas = datos?.totalPaginas ?? 1;

  return (
    <>
      <PageHeader
        title="Registros de acceso"
        description="Historial de auditoría: ingresos, salidas, intentos fallidos y bloqueos. Las horas se muestran en tu zona horaria."
      />
      <Card padded={false}>
        <form
          className="flex flex-wrap items-center gap-3 border-b border-brand-100 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (borrador.trim() === usuario) void cargar();
            else aplicarUsuario();
          }}
        >
          <Select
            value={evento}
            onChange={(e) => { setPagina(1); setEvento(e.target.value); }}
            className="w-56"
            aria-label="Filtrar por evento"
          >
            <option value="">Todos los eventos</option>
            {Object.entries(EVENTOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
          <Input
            placeholder="Filtrar por usuario…"
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            maxLength={100}
            className="w-56"
            aria-label="Filtrar por usuario"
          />
          <Select
            value={orden}
            onChange={(e) => { setPagina(1); setOrden(e.target.value === 'ASC' ? 'ASC' : 'DESC'); }}
            className="w-48"
            aria-label="Orden cronológico"
          >
            <option value="DESC">Más recientes primero</option>
            <option value="ASC">Más antiguos primero</option>
          </Select>
          <Button type="submit" variant="secondary" icon={<Search className="h-4 w-4" />}>Buscar</Button>
          <Button type="button" variant="ghost" onClick={() => void cargar()} icon={<RefreshCw className="h-4 w-4" />}>
            Actualizar
          </Button>
        </form>

        {loading && !datos ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><ErrorBanner message={error} onRetry={() => void cargar()} /></div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title="Sin registros"
            description={evento || usuario ? 'No hay eventos que coincidan con los filtros.' : 'Todavía no se ha registrado ningún evento.'}
          />
        ) : (
          <>
            <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-50 text-xs uppercase tracking-wide text-brand-500">
                  <tr>
                    <th className="px-5 py-3">Fecha y hora</th>
                    <th className="px-5 py-3">Usuario</th>
                    <th className="px-5 py-3">Rol</th>
                    <th className="px-5 py-3">Evento</th>
                    <th className="px-5 py-3">IP</th>
                    <th className="px-5 py-3">Navegador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {items.map((l) => {
                    const ev = EVENTOS[l.evento] ?? { label: l.evento, clase: 'bg-brand-100 text-brand-600 ring-brand-200' };
                    return (
                      <tr key={l.id}>
                        <td className="whitespace-nowrap px-5 py-3 text-brand-600" title={`UTC: ${l.fechaHora}`}>
                          {formatoFecha(l.fechaHora)}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-brand-900">{l.usuario ?? '—'}</p>
                          {l.objetivo && <p className="text-xs text-brand-500">Afectado: {l.objetivo}</p>}
                        </td>
                        <td className="px-5 py-3 text-brand-600">{l.rol ?? '—'}</td>
                        <td className="px-5 py-3"><Badge className={ev.clase}>{ev.label}</Badge></td>
                        <td className="px-5 py-3 font-mono text-xs text-brand-500">{l.ip ?? '—'}</td>
                        <td className="px-5 py-3 text-brand-600" title={l.browser ?? ''}>{describirNavegador(l.browser)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-100 px-5 py-3 text-sm text-brand-600">
              <p>
                {datos?.total ?? 0} registro{datos?.total === 1 ? '' : 's'} · Página {datos?.pagina ?? pagina} de {totalPaginas}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={pagina <= 1 || loading}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  icon={<ChevronLeft className="h-4 w-4" />}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={pagina >= totalPaginas || loading}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                >
                  Siguiente <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
