import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { KeyRound, Lock, Pencil, Plus, Power, Unlock, UserCog } from 'lucide-react';
import { adminService } from '../../services/admin.service';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../../components/ui/Feedback';
import { Button, IconButton } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PasswordStrengthMeter } from '../../components/auth/PasswordStrengthMeter';
import { PasswordTemporalModal } from '../../components/admin/PasswordTemporalModal';
import { evaluarPassword } from '../../utils/password';
import type { CuentaProfesor, ResultadoRestablecimiento } from '../../types';

const bloqueada = (p: CuentaProfesor) => !!p.bloqueadoHasta && new Date(p.bloqueadoHasta) > new Date();

export default function AdminProfesoresPage() {
  const toast = useToast();
  const [lista, setLista] = useState<CuentaProfesor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const [modal, setModal] = useState<{ editar: CuentaProfesor | null } | null>(null);
  const [aDesactivar, setADesactivar] = useState<CuentaProfesor | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [aRestablecer, setARestablecer] = useState<CuentaProfesor | null>(null);
  const [resultado, setResultado] = useState<ResultadoRestablecimiento | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLista(await adminService.listarProfesores());
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron cargar los profesores.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const filtrada = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return q ? lista.filter((p) => `${p.nombreCompleto} ${p.usuario}`.toLowerCase().includes(q)) : lista;
  }, [lista, busqueda]);

  const accion = async (fn: () => Promise<unknown>, ok: string) => {
    setTrabajando(true);
    try {
      await fn();
      toast.success(ok);
      await cargar();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setTrabajando(false);
    }
  };

  /** Genera una contraseña temporal (se muestra una sola vez) y deja al profesor con el cambio obligatorio pendiente. */
  const restablecer = async () => {
    const p = aRestablecer;
    if (!p) return;
    setTrabajando(true);
    try {
      const res = await adminService.restablecerProfesor(p.id);
      setARestablecer(null);
      setResultado(res);
      await cargar();
    } catch (e) {
      setARestablecer(null);
      toast.error(getErrorMessage(e, 'No se pudo restablecer la contraseña.'));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Profesores"
        description="Gestiona las cuentas con rol Profesor."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ editar: null })}>Nuevo profesor</Button>}
      />

      <Card padded={false}>
        <div className="border-b border-brand-100 p-4">
          <Input placeholder="Buscar por nombre o usuario…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="max-w-sm" />
        </div>
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><ErrorBanner message={error} onRetry={() => void cargar()} /></div>
        ) : filtrada.length === 0 ? (
          <EmptyState icon={<UserCog className="h-6 w-6" />} title="Sin profesores" description="Crea la primera cuenta o el administrador puede crear sus credenciales." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-brand-500">
                <tr><th className="px-5 py-3">Profesor</th><th className="px-5 py-3">Usuario</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3 text-right">Acciones</th></tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {filtrada.map((p) => (
                  <tr key={p.id} className={p.activo ? '' : 'opacity-60'}>
                    <td className="px-5 py-3 font-semibold text-brand-900">{p.nombreCompleto}</td>
                    <td className="px-5 py-3 text-brand-600">{p.usuario}</td>
                    <td className="px-5 py-3">
                      {bloqueada(p) ? (
                        <Badge className="bg-amber-50 text-amber-700 ring-amber-200"><Lock className="h-3 w-3" />Bloqueada</Badge>
                      ) : p.activo ? (
                        <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">Activa</Badge>
                      ) : (
                        <Badge className="bg-brand-100 text-brand-600 ring-brand-200">Inactiva</Badge>
                      )}
                      {p.debeCambiarPassword && (
                        <Badge className="ml-1.5 bg-sky-50 text-sky-700 ring-sky-200">Debe cambiar contraseña</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        {bloqueada(p) && (
                          <IconButton label="Desbloquear" disabled={trabajando} onClick={() => void accion(() => adminService.desbloquearProfesor(p.id), 'Cuenta desbloqueada.')}>
                            <Unlock className="h-4 w-4" />
                          </IconButton>
                        )}
                        {p.activo && (
                          <IconButton label="Generar contraseña temporal" disabled={trabajando} onClick={() => setARestablecer(p)}>
                            <KeyRound className="h-4 w-4" />
                          </IconButton>
                        )}
                        <IconButton label="Editar" onClick={() => setModal({ editar: p })}><Pencil className="h-4 w-4" /></IconButton>
                        {p.activo ? (
                          <IconButton label="Desactivar" onClick={() => setADesactivar(p)}><Power className="h-4 w-4 text-rose-600" /></IconButton>
                        ) : (
                          <IconButton label="Reactivar" disabled={trabajando} onClick={() => void accion(() => adminService.actualizarProfesor(p.id, { activo: true }), 'Cuenta reactivada.')}>
                            <Power className="h-4 w-4 text-emerald-600" />
                          </IconButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {modal && (
        <ProfesorModal
          editar={modal.editar}
          onClose={() => setModal(null)}
          onSaved={async (msg, credenciales) => {
            setModal(null);
            toast.success(msg);
            if (credenciales) setResultado(credenciales);
            await cargar();
          }}
        />
      )}

      <ConfirmDialog
        open={!!aRestablecer}
        title="Generar contraseña temporal"
        message={`Se generará una contraseña temporal para ${aRestablecer?.nombreCompleto ?? ''}. La contraseña actual dejará de funcionar, sus sesiones se cerrarán y deberá cambiarla al ingresar. Verás la nueva contraseña una sola vez.`}
        confirmLabel="Generar"
        loading={trabajando}
        onCancel={() => setARestablecer(null)}
        onConfirm={() => void restablecer()}
      />
      <PasswordTemporalModal resultado={resultado} onClose={() => setResultado(null)} />

      <ConfirmDialog
        open={!!aDesactivar}
        title="Desactivar cuenta"
        message={`${aDesactivar?.nombreCompleto ?? ''} ya no podrá iniciar sesión. Sus cursos y registros se conservan.`}
        confirmLabel="Desactivar"
        loading={trabajando}
        onCancel={() => setADesactivar(null)}
        onConfirm={() => {
          const p = aDesactivar;
          setADesactivar(null);
          if (p) void accion(() => adminService.desactivarProfesor(p.id), 'Cuenta desactivada.');
        }}
      />
    </>
  );
}

function ProfesorModal({ editar, onClose, onSaved }: { editar: CuentaProfesor | null; onClose: () => void; onSaved: (msg: string, credenciales?: ResultadoRestablecimiento) => void | Promise<void> }) {
  const [nombre, setNombre] = useState(editar?.nombre ?? '');
  const [apellido, setApellido] = useState(editar?.apellido ?? '');
  const [usuario, setUsuario] = useState(editar?.usuario ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valido = /^[a-z0-9._-]{3,30}$/.test(usuario.trim().toLowerCase()) &&
    (editar ? !!nombre.trim() && !!apellido.trim() : true);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valido) return;
    setSaving(true);
    setError(null);
    try {
      if (editar) {
        await adminService.actualizarProfesor(editar.id, {
          nombre: nombre.trim(),
          apellido: apellido.trim(),
        });
        await onSaved('Profesor actualizado.');
      } else {
        const credenciales = await adminService.crearProfesor({ usuario: usuario.trim().toLowerCase() });
        await onSaved('Profesor creado correctamente.', credenciales);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={editar ? 'Editar profesor' : 'Nuevo profesor'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button type="submit" form="form-profesor" loading={saving} disabled={!valido}>{editar ? 'Guardar' : 'Crear profesor'}</Button>
        </>
      }
    >
      <form id="form-profesor" onSubmit={onSubmit} className="space-y-4">
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {!editar ? (
          <Field label="Nombre de usuario" htmlFor="p-usuario" hint="El profesor utilizará este usuario para iniciar sesión. TEST FISICOS generará una contraseña temporal segura automáticamente.">
            <Input id="p-usuario" value={usuario} onChange={(e) => setUsuario(e.target.value.toLowerCase())} autoComplete="off" placeholder="ej. marcela.quispe" />
          </Field>
        ) : (
          <>
            <Field label="Nombre de usuario" htmlFor="p-usuario" hint="Identificador para iniciar sesión.">
              <Input id="p-usuario" value={usuario} onChange={(e) => setUsuario(e.target.value.toLowerCase())} autoComplete="off" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="p-nombre"><Input id="p-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} /></Field>
              <Field label="Apellido" htmlFor="p-apellido"><Input id="p-apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} /></Field>
            </div>
            <p className="text-xs text-brand-500">Para cambiar la contraseña utiliza la acción «Generar contraseña temporal» de la tabla.</p>
          </>
        )}
      </form>
    </Modal>
  );
}
