export type Genero = 'M' | 'F';
export type TipoPrueba = 'ROCKPORT' | 'COOPER';

export type Rol = 'ADMIN' | 'PROFESOR' | 'ESTUDIANTE';

export interface Usuario {
  id: number;
  nombre: string;
  /** Identificador de acceso (nombre de usuario). */
  email: string;
  /** Siempre se toma del JWT, nunca de localStorage. */
  rol: Rol;
  /** Solo rol ESTUDIANTE */
  estudianteId?: number | null;
  /** true tras un restablecimiento del administrador: debe cambiar su contraseña antes de continuar. */
  debeCambiarPassword?: boolean;
}

export interface UsuarioSesion {
  id: number;
  nombre: string;
  apellido?: string | null;
  email: string;
  usuario?: string | null;
  rol: Rol;
  estudianteId?: number | null;
  debeCambiarPassword?: boolean;
}

export interface LoginResponse {
  message: string;
  access_token: string;
  usuario: UsuarioSesion;
  /** Alias de `usuario` (compatibilidad). */
  profesor: UsuarioSesion;
}

export interface JwtPayload {
  sub: number;
  email: string;
  rol?: Rol;
  estudianteId?: number | null;
  /** Cambio de contraseña obligatorio (el backend lo vuelve a comprobar en cada petición). */
  cpw?: boolean;
  exp?: number;
  iat?: number;
}

export interface CambioPasswordPayload {
  passwordActual: string;
  passwordNueva: string;
  confirmacion: string;
}

export interface RegisterPayload {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
}

/* ───── ADMIN ───── */
export interface CuentaProfesor {
  id: number;
  nombre: string | null;
  apellido: string | null;
  nombreCompleto: string;
  usuario: string;
  rol: Rol | null;
  activo: boolean;
  bloqueadoHasta: string | null;
  intentoFallidos: number;
  debeCambiarPassword?: boolean;
  createdAt: string;
}

export type EstadoSolicitud = 'PENDIENTE' | 'RESTABLECIDA' | 'RECHAZADA';

export interface SolicitudRecuperacion {
  id: number;
  estado: EstadoSolicitud;
  profesorId: number;
  profesor: string;
  usuario: string | null;
  fechaSolicitud: string;
  fechaResolucion: string | null;
  resueltaPor: string | null;
}

/** Respuesta de restablecer la contraseña de un profesor: la contraseña temporal solo llega esta vez. */
export interface ResultadoRestablecimiento {
  tipo?: 'creacion' | 'restablecimiento';
  profesor: { id: number; nombre: string; usuario: string | null };
  passwordTemporal: string;
  aviso: string;
}

export interface EstadoCuentaEstudiante {
  estudianteId: number;
  tieneCuenta: boolean;
  usuario: string | null;
  activo: boolean | null;
  passwordActualizadaEn: string | null;
}

export type EventoAcceso =
  | 'INGRESO'
  | 'SALIDA'
  | 'REGISTRO'
  | 'INTENTO_FALLIDO'
  | 'CUENTA_BLOQUEADA'
  | 'SOLICITUD_RECUPERACION'
  | 'PASSWORD_RESTABLECIDA_ADMIN'
  | 'SOLICITUD_RECHAZADA'
  | 'PASSWORD_CAMBIADA'
  | 'CUENTA_ESTUDIANTE_CREADA'
  | 'PASSWORD_ESTUDIANTE_RESTABLECIDA';

export interface LogAcceso {
  id: number;
  evento: EventoAcceso;
  usuario: string | null;
  rol: Rol | null;
  /** Cuenta afectada en acciones administrativas. */
  objetivo: string | null;
  ip: string | null;
  browser: string | null;
  /** Instante absoluto en ISO 8601 (UTC). */
  fechaHora: string;
}

export interface LogsPagina {
  items: LogAcceso[];
  total: number;
  pagina: number;
  tamano: number;
  totalPaginas: number;
}

export interface LogsFiltro {
  evento?: string;
  usuario?: string;
  orden?: 'ASC' | 'DESC';
  pagina?: number;
  tamano?: number;
}

export interface EstadisticasGenerales {
  totales: { profesores: number; cursos: number; estudiantes: number; salas: number; evaluaciones: number };
  promedioVo2Max: number;
  distribucionValoracion: Record<string, number>;
  rendimientoPorCurso: {
    cursoId: number;
    curso: string;
    profesor: string;
    evaluaciones: number;
    promedioVo2Max: number;
  }[];
}

/* ───── ESTUDIANTE (vista de consultas) ───── */
export interface Calificacion {
  idParticipacion: number;
  fecha: string;
  sala: string;
  tipoTest: string;
  tiempoSegundos: number | null;
  distanciaMetros: number | null;
  frecuenciaCardiacaFinal: number | null;
  vo2MaxCalculado: number | null;
  valoracion: string | null;
}

export interface MisCalificaciones {
  estudiante: { idEstudiante: number; nombre: string; apellidos: string; curso: string | null; gestion: string | null };
  resumen: {
    totalTests: number;
    mejorVo2Max: number | null;
    ultimoVo2Max: number | null;
    ultimaValoracion: string | null;
  };
  insignias: Insignia[];
  calificaciones: Calificacion[];
}

export interface Curso {
  idCurso: number;
  nombre: string;
  gestion: string;
  profesorId: number;
  activo: boolean;
  createdAt?: string;
}

export interface Estudiante {
  idEstudiante: number;
  cursoId: number;
  nombre: string;
  apellidos: string;
  fechaNacimiento: string;
  genero: Genero;
  pesoKg: number;
  estatura: number;
  activo: boolean;
  /** Ficha médica */
  observacionesMedicas?: string | null;
  alergias?: string | null;
  restriccionesFisicas?: string | null;
}

export interface EstudianteForm {
  nombre: string;
  apellidos: string;
  fechaNacimiento: string;
  genero: Genero;
  pesoKg: number;
  estatura: number;
  observacionesMedicas: string;
  alergias: string;
  restriccionesFisicas: string;
}

export interface Insignia {
  codigo: string;
  nombre: string;
  descripcion: string;
  /** nombre de icono lucide */
  icono: string;
  color: string;
  fechaObtenida?: string;
}

export interface TipoTest {
  idTipoTest: number;
  nombre: string;
  descripcion?: string;
  unidadesMedida?: string;
  codigo: TipoPrueba;
}

export interface SalaTest {
  idSala: number;
  titulo: string;
  cursoId: number;
  tipoTestId: number;
  activa: boolean;
  fechaCreacion?: string;
  tipoTest?: { idTipoTest: number; nombre: string } | null;
}

export interface Participacion {
  idParticipacion?: number;
  salaId: number;
  estudianteId?: number;
  estudiante?: Pick<Estudiante, 'idEstudiante' | 'nombre' | 'apellidos'> | null;
  tiempoSegundos: number | null;
  distanciaMetros: number | null;
  frecuenciaCardiacaFinal: number | null;
  vo2MaxCalculado: number | null;
  valoracion: string | null;
  completado: boolean;
  /** Insignias ganadas con este registro (solo en la respuesta de POST/PATCH) */
  insigniasNuevas?: Insignia[];
}

export interface RegistroPrueba {
  salaId: number;
  estudianteId: number;
  tipoPrueba: TipoPrueba;
  tiempoSegundos?: number;
  distanciaMetros?: number;
  frecuenciaCardiacaFinal?: number;
  /** true = el profesor confirma el riesgo ante una advertencia por ficha médica */
  confirmarRiesgo?: boolean;
}

export interface ResumenCurso {
  totalEvaluados: number;
  promedioVo2Max: number;
  distribucionValoracion: Record<string, number>;
  detalles: Participacion[];
}
