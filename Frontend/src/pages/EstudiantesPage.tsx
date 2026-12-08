import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Eye, KeyRound, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCursos } from '../hooks/useCursos';
import { usePersistedState } from '../hooks/usePersistedState';
import { estudiantesService } from '../services/estudiantes.service';
import { getErrorMessage } from '../services/api';
import { Button, IconButton } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Field';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../components/ui/Feedback';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EstudianteFormModal } from '../components/estudiantes/EstudianteFormModal';
import { PerfilEstudianteModal } from '../components/estudiantes/PerfilEstudianteModal';
import { CredencialesEstudianteModal } from '../components/estudiantes/CredencialesEstudianteModal';
import { evaluarRestriccion } from '../utils/restricciones';
import { calcularEdad, calcularIMC, clasificarIMC, formatFecha } from '../utils/format';
import type { Estudiante, EstudianteForm } from '../types';

export default function EstudiantesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { cursos, loading: loadingCursos, error: errorCursos, reload: reloadCursos } = useCursos();
  const [cursoSel, setCursoSel] = usePersistedState('tf_curso_sel');

  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState<Estudiante | null>(null);
  const [perfil, setPerfil] = useState<Estudiante | null>(null);
  const [credenciales, setCredenciales] = useState<Estudiante | null>(null);
  const [accesos, setAccesos] = useState<Record<number, string | null>>({});
  const [porEliminar, setPorEliminar] = useState<Estudiante | null>(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    if (loadingCursos || cursos.length === 0) return;
    if (!cursos.some((c) => String(c.idCurso) === cursoSel)) setCursoSel(String(cursos[0].idCurso));
  }, [cursos, loadingCursos, cursoSel, setCursoSel]);

  const cursoActual = useMemo(() => cursos.find((c) => String(c.idCurso) === cursoSel) ?? null, [cursos, cursoSel]);

  const cargar = useCallback(async () => {
    if (!cursoActual) return;
    setLoading(true);
    setError(null);
    try {
      setEstudiantes(await estudiantesService.listarPorCurso(cursoActual.idCurso));
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron cargar los estudiantes.'));
    } finally {
      setLoading(false);
    }
  }, [cursoActual]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cargarAccesos = useCallback(async () => {
    if (!cursoActual) return;
    try {
      const filas = await estudiantesService.cuentasDeCurso(cursoActual.idCurso);
      setAccesos(Object.fromEntries(filas.map((f) => [f.estudianteId, f.usuario])));
    } catch {
      setAccesos({});
    }
  }, [cursoActual]);

  useEffect(() => {
    void cargarAccesos();
  }, [cargarAccesos]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return estudiantes;
    return estudiantes.filter((e) => `${e.nombre} ${e.apellidos}`.toLowerCase().includes(q));
  }, [estudiantes, busqueda]);

  const guardar = async (form: EstudianteForm) => {
    if (!cursoActual) return;
    try {
      if (editando) {
        await estudiantesService.actualizar(editando.idEstudiante, form);
        toast.success('Estudiante actualizado correctamente.');
      } else {
        await estudiantesService.crear(cursoActual.idCurso, form);
        toast.success('Estudiante registrado correctamente.');
      }
      setFormOpen(false);
      await cargar();
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo guardar el estudiante.'));
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await estudiantesService.eliminar(porEliminar.idEstudiante);
      toast.success('Estudiante dado de baja.');
      setPorEliminar(null);
      await cargar();
    } catch (e) {
      toast.error(getErrorMessage(e, 'No se pudo eliminar el estudiante.'));
    } finally {
      setEliminando(false);
    }
  };

  if (loadingCursos) return <Spinner />;
  if (errorCursos) return <ErrorBanner message={errorCursos} onRetry={reloadCursos} />;

  if (cursos.length === 0) {
    const esProfesor = user?.rol === 'PROFESOR';
    return (
      <>
        <PageHeader title="Estudiantes" />
        <Card>
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title={esProfesor ? 'Primero crea un curso' : 'No hay cursos registrados'}
            description={
              esProfesor
                ? 'Los estudiantes se registran dentro de un curso.'
                : 'Los estudiantes se registran dentro de los cursos creados por los profesores.'
            }
            action={
              esProfesor ? (
                <Link to="/cursos" className="inline-flex h-10 items-center rounded-lg bg-accent-600 px-4 text-sm font-semibold text-white hover:bg-accent-700">
                  Ir a Cursos
                </Link>
              ) : undefined
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Estudiantes"
        description="Registro de datos antropométricos por curso."
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditando(null);
              setFormOpen(true);
            }}
          >
            Nuevo estudiante
          </Button>
        }
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-brand-100 p-4 sm:flex-row sm:items-center sm:p-5">
          <Select value={cursoSel} onChange={(e) => setCursoSel(e.target.value)} className="sm:w-72" aria-label="Curso">
            {cursos.map((c) => (
              <option key={c.idCurso} value={c.idCurso}>
                {c.nombre} · {c.gestion}
              </option>
            ))}
          </Select>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-400" aria-hidden />
            <Input className="pl-9" placeholder="Buscar estudiante…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar estudiante" />
          </div>
          <p className="text-sm text-brand-500 sm:ml-auto">
            {filtrados.length} {filtrados.length === 1 ? 'estudiante' : 'estudiantes'}
          </p>
        </div>

        {error ? (
          <div className="p-5">
            <ErrorBanner message={error} onRetry={cargar} />
          </div>
        ) : loading ? (
          <Spinner />
        ) : filtrados.length === 0 ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title={estudiantes.length === 0 ? 'Este curso aún no tiene estudiantes' : 'Sin resultados'}
            description={estudiantes.length === 0 ? 'Registra al primero con sus datos antropométricos.' : 'Prueba con otro nombre.'}
            action={
              estudiantes.length === 0 ? (
                <Button
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setEditando(null);
                    setFormOpen(true);
                  }}
                >
                  Registrar estudiante
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-100 bg-brand-50/70 text-xs font-bold uppercase tracking-wider text-brand-500">
                  <th className="px-5 py-3">Estudiante</th>
                  <th className="px-4 py-3">Nacimiento</th>
                  <th className="px-4 py-3">Género</th>
                  <th className="px-4 py-3">Peso</th>
                  <th className="px-4 py-3">Estatura</th>
                  <th className="px-4 py-3">IMC</th>
                  <th className="px-4 py-3">Acceso</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((e) => {
                  const imc = calcularIMC(e.pesoKg, e.estatura);
                  return (
                    <tr key={e.idEstudiante} className="border-b border-brand-100/70 last:border-0 odd:bg-white even:bg-brand-50/40 hover:bg-accent-50/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-brand-900">
                          {e.nombre} {e.apellidos}
                        </p>
                        <p className="text-xs text-brand-500">
                          {calcularEdad(e.fechaNacimiento) ?? '—'} años
                          {evaluarRestriccion(e, 'COOPER').nivel !== 'NINGUNA' && (
                            <span className="ml-2 inline-flex items-center gap-1 font-semibold text-amber-700" title={e.restriccionesFisicas ?? ''}>
                              <AlertTriangle className="h-3 w-3" aria-hidden /> Restricción médica
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-brand-600">{formatFecha(e.fechaNacimiento)}</td>
                      <td className="px-4 py-3.5">
                        <Badge className={e.genero === 'F' ? 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200' : 'bg-sky-50 text-sky-700 ring-sky-200'}>
                          {e.genero === 'F' ? 'Femenino' : 'Masculino'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-brand-700">{e.pesoKg.toFixed(1)} kg</td>
                      <td className="px-4 py-3.5 text-brand-700">{e.estatura.toFixed(0)} cm</td>
                      <td className="px-4 py-3.5 text-brand-700">
                        {imc !== null ? (
                          <>
                            <span className="font-semibold">{imc.toFixed(1)}</span>{' '}
                            <span className="text-xs text-brand-500">{clasificarIMC(imc)}</span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {e.idEstudiante in accesos ? (
                          <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200" >
                            <span title={accesos[e.idEstudiante] ?? ''}>Usuario creado</span>
                          </Badge>
                        ) : (
                          <Badge className="bg-brand-100 text-brand-600 ring-brand-200">Sin usuario</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <IconButton label={`Ver perfil de ${e.nombre}`} onClick={() => setPerfil(e)}>
                            <Eye className="h-4 w-4" />
                          </IconButton>
                          <IconButton label={`Usuario y contraseña de ${e.nombre}`} onClick={() => setCredenciales(e)}>
                            <KeyRound className="h-4 w-4" />
                          </IconButton>
                          <IconButton
                            label={`Editar ${e.nombre}`}
                            onClick={() => {
                              setEditando(e);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </IconButton>
                          <IconButton label={`Eliminar ${e.nombre}`} onClick={() => setPorEliminar(e)} className="hover:bg-rose-50 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <EstudianteFormModal
        open={formOpen}
        estudiante={editando}
        cursoNombre={cursoActual?.nombre}
        onClose={() => setFormOpen(false)}
        onSubmit={guardar}
      />
      <PerfilEstudianteModal estudiante={perfil} onClose={() => setPerfil(null)} onCuentaCambio={() => void cargarAccesos()} />
      <CredencialesEstudianteModal estudiante={credenciales} onClose={() => setCredenciales(null)} onCambio={() => void cargarAccesos()} />
      <ConfirmDialog
        open={!!porEliminar}
        title="Dar de baja al estudiante"
        message={`¿Eliminar a ${porEliminar?.nombre} ${porEliminar?.apellidos}? Es una baja lógica: dejará de mostrarse pero sus registros se conservan.`}
        loading={eliminando}
        onConfirm={confirmarEliminar}
        onCancel={() => setPorEliminar(null)}
      />
    </>
  );
}
