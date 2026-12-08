import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCursos } from '../hooks/useCursos';
import { cursosService } from '../services/cursos.service';
import { estudiantesService } from '../services/estudiantes.service';
import { getErrorMessage } from '../services/api';
import { Button, IconButton } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CursoFormModal } from '../components/cursos/CursoFormModal';
import type { Curso } from '../types';

export default function CursosPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { cursos, loading, error, reload } = useCursos();
  const puedeCrear = user?.rol === 'PROFESOR';

  const [conteos, setConteos] = useState<Record<number, number>>({});
  const [busqueda, setBusqueda] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState<Curso | null>(null);
  const [porEliminar, setPorEliminar] = useState<Curso | null>(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const res = await Promise.allSettled(cursos.map((c) => estudiantesService.listarPorCurso(c.idCurso)));
      if (cancel) return;
      const map: Record<number, number> = {};
      res.forEach((r, i) => {
        if (r.status === 'fulfilled') map[cursos[i].idCurso] = r.value.length;
      });
      setConteos(map);
    })();
    return () => {
      cancel = true;
    };
  }, [cursos]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return cursos;
    return cursos.filter((c) => c.nombre.toLowerCase().includes(q) || c.gestion.includes(q));
  }, [cursos, busqueda]);

  const abrirCrear = () => {
    if (!puedeCrear) return;
    setEditando(null);
    setFormOpen(true);
  };
  const abrirEditar = (c: Curso) => {
    setEditando(c);
    setFormOpen(true);
  };

  const guardar = async (values: { nombre: string; gestion: string }) => {
    try {
      if (editando) {
        await cursosService.actualizar(editando.idCurso, values);
        toast.success('Curso actualizado correctamente.');
      } else {
        if (!puedeCrear) return;
        await cursosService.crear(values);
        toast.success('Curso creado correctamente.');
      }
      setFormOpen(false);
      await reload();
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo guardar el curso.'));
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await cursosService.eliminar(porEliminar.idCurso);
      toast.success(`Curso "${porEliminar.nombre}" dado de baja.`);
      setPorEliminar(null);
      await reload();
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo eliminar el curso.'));
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Cursos"
        description={puedeCrear ? 'Administra los cursos y paralelos que tienes a cargo.' : 'Consulta los cursos y paralelos registrados por los profesores.'}
        actions={
          puedeCrear ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={abrirCrear}>
              Nuevo curso
            </Button>
          ) : undefined
        }
      />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {!error && (
        <Card padded={false}>
          <div className="flex flex-col gap-3 border-b border-brand-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="relative sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" aria-hidden />
              <Input
                className="pl-9"
                placeholder="Buscar por nombre o gestión…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar cursos"
              />
            </div>
            <p className="text-sm text-brand-500">
              {filtrados.length} {filtrados.length === 1 ? 'curso' : 'cursos'}
            </p>
          </div>

          {loading ? (
            <Spinner />
          ) : filtrados.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-7 w-7" />}
              title={cursos.length === 0 ? (puedeCrear ? 'Aún no tienes cursos' : 'No hay cursos registrados') : 'Sin resultados'}
              description={
                cursos.length === 0
                  ? puedeCrear
                    ? 'Crea tu primer curso para empezar a registrar estudiantes y tomar tests.'
                    : 'Los cursos son creados por los profesores.'
                  : 'Prueba con otro término de búsqueda.'
              }
              action={
                cursos.length === 0 && puedeCrear ? (
                  <Button icon={<Plus className="h-4 w-4" />} onClick={abrirCrear}>
                    Crear curso
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-100 bg-brand-50/70 text-xs font-bold uppercase tracking-wider text-brand-500">
                    <th className="px-5 py-3">Curso</th>
                    <th className="px-5 py-3">Gestión</th>
                    <th className="hidden px-5 py-3 sm:table-cell">Estudiantes</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((c) => (
                    <tr key={c.idCurso} className="border-b border-brand-100/70 last:border-0 odd:bg-white even:bg-brand-50/40 hover:bg-accent-50/50">
                      <td className="px-5 py-3.5 font-semibold text-brand-900">{c.nombre}</td>
                      <td className="px-5 py-3.5 text-brand-600">{c.gestion}</td>
                      <td className="hidden px-5 py-3.5 text-brand-600 sm:table-cell">
                        {conteos[c.idCurso] ?? '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge className={c.activo ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-brand-100 text-brand-600 ring-brand-200'}>
                          {c.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <IconButton label={`Editar ${c.nombre}`} onClick={() => abrirEditar(c)}>
                            <Pencil className="h-4 w-4" />
                          </IconButton>
                          <IconButton label={`Eliminar ${c.nombre}`} onClick={() => setPorEliminar(c)} className="hover:bg-rose-50 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <CursoFormModal open={formOpen} curso={editando} onClose={() => setFormOpen(false)} onSubmit={guardar} />
      <ConfirmDialog
        open={!!porEliminar}
        title="Dar de baja el curso"
        message={`¿Seguro que deseas eliminar "${porEliminar?.nombre}"? Es una baja lógica: el curso dejará de mostrarse pero sus datos se conservan.`}
        loading={eliminando}
        onConfirm={confirmarEliminar}
        onCancel={() => setPorEliminar(null)}
      />
    </>
  );
}
