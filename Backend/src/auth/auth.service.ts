import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { EventoAcceso, LogAcceso } from './entities/log-acceso.entity.js';
import { AuditoriaService } from './auditoria.service.js';
import { RateLimitService } from './rate-limit/rate-limit.service.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { RolService } from '../rol/rol.service.js';
import { AccessService } from '../common/access/access.service.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { evaluarPassword } from './utils/password-policy.js';
import {
  LOCK_ADMIN_INICIAL,
  normalizarUsuarioAdmin,
  validarPasswordAdmin,
  validarUsuarioAdmin,
} from './utils/admin-inicial.js';
import { TurnstileService } from './turnstile/turnstile.service.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';
import type { LoginDto } from './dto/login.dto.js';
import type { CrearCuentaEstudianteDto } from './dto/crear-cuenta-estudiante.dto.js';
import type { RestablecerPasswordEstudianteDto } from './dto/restablecer-password-estudiante.dto.js';
import type { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import type { LogsQueryDto } from './dto/logs-query.dto.js';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 15;
const SALT_ROUNDS = 10;
const VENTANA_LOGIN_MS = 15 * 60_000;
const MAX_LOGIN_POR_USUARIO = 10;

/** Escapa los comodines de LIKE (porcentaje, guion bajo y barra invertida) para una búsqueda literal. */
export const escaparLike = (valor: string) => valor.replace(/[\\%_]/g, (c) => `\\${c}`);

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(Profesor)
    private readonly cuentaRepository: Repository<Profesor>,
    @InjectRepository(LogAcceso)
    private readonly logAccesoRepository: Repository<LogAcceso>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly rolService: RolService,
    private readonly access: AccessService,
    private readonly turnstile: TurnstileService,
    private readonly auditoria: AuditoriaService,
    private readonly rateLimit: RateLimitService,
  ) {}

  private hashFicticio?: Promise<string>;

  private get limiteLoginPorIp() {
    return Number(this.config.get<string>('RATE_LIMIT_LOGIN_MAX') ?? 100);
  }

  private get limiteFallosPorIp() {
    return Number(this.config.get<string>('RATE_LIMIT_LOGIN_FALLOS_MAX') ?? 30);
  }

  /** Siembra los roles y garantiza que exista una cuenta ADMIN (ver `asegurarAdministradorInicial`). */
  async onModuleInit() {
    await this.rolService.sembrarRoles();
    await this.asegurarAdministradorInicial();
  }

  /**
   * Creación del ADMIN inicial a partir de ADMIN_USER / ADMIN_PASSWORD (en Render: Environment).
   *
   *  1. Si ya existe una cuenta con rol ADMIN, se conserva TAL CUAL: no se sobrescribe su contraseña, su usuario
   *     ni nada más, y ADMIN_USER/ADMIN_PASSWORD se ignoran. Nunca se crea un segundo ADMIN.
   *  2. Si no existe, ADMIN_USER y ADMIN_PASSWORD son obligatorios y la contraseña debe cumplir la política.
   *  3. En producción, si no se puede dejar un ADMIN creado (faltan credenciales, contraseña débil o de ejemplo,
   *     usuario ocupado, error al guardar) el arranque FALLA con un error claro (nunca con la contraseña).
   *  4. En desarrollo/test solo se avisa y la app arranca igualmente (se mantiene el comportamiento anterior).
   *
   * La comprobación y la creación van en una transacción protegida por un bloqueo consultivo de PostgreSQL, de modo
   * que dos instancias arrancando a la vez no pueden crear dos administradores.
   */
  async asegurarAdministradorInicial(): Promise<void> {
    const produccion = this.config.get<string>('NODE_ENV') === 'production';
    const usuario = normalizarUsuarioAdmin(this.config.get<string>('ADMIN_USER'));
    const password = this.config.get<string>('ADMIN_PASSWORD');
    const rol = await this.rolService.findByNombre(TipoRol.ADMIN);

    const noSePuedeCrear = (motivos: string[]): void => {
      const detalle = motivos.join(' ');
      if (produccion) {
        throw new Error(
          `No existe ninguna cuenta ADMIN y no se pudo crear la inicial. ${detalle} ` +
            'Define ADMIN_USER y ADMIN_PASSWORD (contraseña que cumpla la política) en las variables de entorno y reinicia.',
        );
      }
      this.logger.warn(`No se creó ninguna cuenta ADMIN. ${detalle}`);
    };

    await this.cuentaRepository.manager.transaction(async (m) => {
      await m.query('SELECT pg_advisory_xact_lock($1)', [LOCK_ADMIN_INICIAL]);
      const repo = m.getRepository(Profesor);

      const existente = await repo.findOne({ where: { rolId: rol.idRol } });
      if (existente) {
        if (existente.activo === false) {
          this.logger.warn('La cuenta ADMIN existente está inactiva; no se modifica automáticamente.');
        }
        this.logger.log('Cuenta ADMIN existente: se conserva sin cambios (ADMIN_USER/ADMIN_PASSWORD se ignoran).');
        return;
      }

      if (!usuario || !password) {
        return noSePuedeCrear(['Faltan ADMIN_USER y/o ADMIN_PASSWORD.']);
      }

      if (produccion) {
        const errores = [...validarUsuarioAdmin(usuario), ...validarPasswordAdmin(password, usuario)];
        if (errores.length > 0) return noSePuedeCrear(errores);
      }

      if (await repo.findOne({ where: { usuario } })) {
        return noSePuedeCrear(['ADMIN_USER ya pertenece a otra cuenta que no es ADMIN; elige otro usuario.']);
      }

      const nombre = this.config.get<string>('ADMIN_NOMBRE')?.trim() || 'Administrador';
      try {
        await repo.save(
          repo.create({
            nombre,
            apellido: 'Sistema',
            nombreCompleto: `${nombre} Sistema`,
            email: null,
            usuario,
            passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
            rolId: rol.idRol,
            activo: true,
            debeCambiarPassword: false,
          }),
        );
      } catch (e) {
        const err = e as { code?: string; message?: string };
        this.logger.error(`No se pudo guardar la cuenta ADMIN inicial (${err.code ?? 'error'}).`);
        return noSePuedeCrear(['Error al guardar la cuenta en la base de datos.']);
      }
      this.logger.log(`Cuenta ADMIN inicial creada: ${usuario}`);
    });
  }


  /**
   * PROFESOR/ADMIN crean el usuario y la contraseña de un estudiante (rol ESTUDIANTE vinculado a su ficha).
   * No requiere correo. Un estudiante solo puede tener UNA cuenta (también lo garantiza un índice único en BD).
   */
  async crearCuentaEstudiante(dto: CrearCuentaEstudianteDto, user: JwtPayload, ip: string, browser: string) {
    const estudiante = await this.access.assertEstudiante(dto.estudianteId, user);

    if (await this.cuentaRepository.findOne({ where: { estudianteId: estudiante.idEstudiante } })) {
      throw new ConflictException(
        'Este estudiante ya tiene un usuario. Usa "Restablecer contraseña" para cambiar su contraseña.',
      );
    }
    if (await this.cuentaRepository.findOne({ where: { usuario: dto.usuario } })) {
      throw new ConflictException('Ese nombre de usuario ya está en uso. Elige otro.');
    }

    const politica = evaluarPassword(dto.password, {
      email: dto.usuario,
      nombre: estudiante.nombre,
      apellido: estudiante.apellidos,
    });
    if (politica.errores.length > 0) throw new BadRequestException(politica.errores);

    const rol = await this.rolService.findByNombre(TipoRol.ESTUDIANTE);
    const nueva = await this.guardarCuenta({
      nombre: estudiante.nombre,
      apellido: estudiante.apellidos,
      email: null,
      usuario: dto.usuario,
      password: dto.password,
      rolId: rol.idRol,
      estudianteId: estudiante.idEstudiante,
      debeCambiarPassword: true,
    });

    await this.registrarLog(EventoAcceso.CUENTA_ESTUDIANTE_CREADA, {
      cuenta: { id: user.sub, usuario: user.email, rol: user.rol },
      objetivo: dto.usuario,
      ip,
      browser,
    });
    return {
      message: 'Usuario del estudiante creado exitosamente',
      usuario: this.aSesion({ ...nueva, rol }),
    };
  }

  /** ¿Tiene el estudiante un usuario? (solo el profesor responsable o un ADMIN). Nunca devuelve el hash. */
  async estadoCuentaEstudiante(estudianteId: number, user: JwtPayload) {
    const estudiante = await this.access.assertEstudiante(estudianteId, user);
    const cuenta = await this.cuentaRepository.findOne({ where: { estudianteId: estudiante.idEstudiante } });
    return {
      estudianteId: estudiante.idEstudiante,
      tieneCuenta: !!cuenta,
      usuario: cuenta ? (cuenta.usuario ?? cuenta.email) : null,
      activo: cuenta ? cuenta.activo !== false : null,
      passwordActualizadaEn: cuenta?.passwordActualizadaEn ?? cuenta?.createdAt ?? null,
    };
  }

  /** Estado de credenciales de todos los estudiantes de un curso (para mostrarlo en la tabla). */
  async cuentasDeCurso(cursoId: number, user: JwtPayload) {
    await this.access.assertCurso(cursoId, user);
    const filas = await this.cuentaRepository
      .createQueryBuilder('c')
      .innerJoin(Estudiante, 'e', 'e."idEstudiante" = c."estudianteId"')
      .where('e."cursoId" = :cursoId', { cursoId })
      .andWhere('e."activo" = true')
      .select('c.estudianteId', 'estudianteId')
      .addSelect('c.usuario', 'usuario')
      .addSelect('c.email', 'email')
      .getRawMany<{ estudianteId: number; usuario: string | null; email: string | null }>();
    return filas.map((f) => ({
      estudianteId: Number(f.estudianteId),
      usuario: f.usuario ?? f.email,
    }));
  }

  /** El profesor responsable (o un ADMIN) fija una nueva contraseña al estudiante. La anterior deja de funcionar. */
  async restablecerPasswordEstudiante(
    estudianteId: number,
    dto: RestablecerPasswordEstudianteDto,
    user: JwtPayload,
    ip: string,
    browser: string,
  ) {
    const estudiante = await this.access.assertEstudiante(estudianteId, user);
    const cuenta = await this.cuentaRepository.findOne({
      where: { estudianteId: estudiante.idEstudiante },
      relations: { rol: true },
    });
    if (!cuenta || cuenta.rol?.nombreRol !== TipoRol.ESTUDIANTE) {
      throw new NotFoundException('Este estudiante todavía no tiene un usuario. Créalo primero.');
    }

    const politica = evaluarPassword(dto.password, {
      email: cuenta.usuario ?? cuenta.email ?? undefined,
      nombre: estudiante.nombre,
      apellido: estudiante.apellidos,
    });
    if (politica.errores.length > 0) throw new BadRequestException(politica.errores);
    if (await bcrypt.compare(dto.password, cuenta.passwordHash)) {
      throw new BadRequestException('La nueva contraseña debe ser distinta de la actual.');
    }

    await this.aplicarNuevaPassword(cuenta, dto.password, { debeCambiar: true });
    await this.registrarLog(EventoAcceso.PASSWORD_ESTUDIANTE_RESTABLECIDA, {
      cuenta: { id: user.sub, usuario: user.email, rol: user.rol },
      objetivo: cuenta.usuario ?? cuenta.email,
      ip,
      browser,
    });
    return { message: 'Contraseña del estudiante actualizada. La anterior ya no funciona.' };
  }


  async login(dto: LoginDto, ip: string, browser: string) {
    this.rateLimit.verificar(`login:fallos:${ip}`, this.limiteFallosPorIp);

    await this.turnstile.verificar(dto.turnstileToken, ip);

    this.rateLimit.consumir(`login:usuario:${dto.identificador}`, MAX_LOGIN_POR_USUARIO, VENTANA_LOGIN_MS);

    const cuenta = await this.cuentaRepository.findOne({
      where: { usuario: dto.identificador },
      relations: { rol: true },
    });

    if (!cuenta || cuenta.activo === false) {
      this.hashFicticio ??= bcrypt.hash('no-es-una-contrasena-real', SALT_ROUNDS);
      await bcrypt.compare(dto.password, await this.hashFicticio);
      this.rateLimit.incrementar(`login:fallos:${ip}`, VENTANA_LOGIN_MS);
      await this.registrarLog(EventoAcceso.INTENTO_FALLIDO, { cuenta, email: dto.identificador, ip, browser });
      throw new UnauthorizedException('Credenciales inválidas o cuenta inactiva.');
    }

    if (cuenta.bloqueadoHasta && new Date() < new Date(cuenta.bloqueadoHasta)) {
      await this.registrarLog(EventoAcceso.CUENTA_BLOQUEADA, { cuenta, email: this.identificadorDe(cuenta), ip, browser });
      throw new UnauthorizedException(
        'La cuenta está temporalmente bloqueada por múltiples intentos fallidos. Intente más tarde.',
      );
    }
    if (cuenta.bloqueadoHasta) {
      cuenta.intentoFallidos = 0;
      cuenta.bloqueadoHasta = null;
    }

    const coincide = await bcrypt.compare(dto.password, cuenta.passwordHash);
    if (!coincide) {
      this.rateLimit.incrementar(`login:fallos:${ip}`, VENTANA_LOGIN_MS);
      cuenta.intentoFallidos += 1;
      if (cuenta.intentoFallidos >= MAX_INTENTOS) {
        cuenta.bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60_000);
      }
      await this.cuentaRepository.save(cuenta);
      await this.registrarLog(
        cuenta.bloqueadoHasta ? EventoAcceso.CUENTA_BLOQUEADA : EventoAcceso.INTENTO_FALLIDO,
        { cuenta, email: this.identificadorDe(cuenta), ip, browser },
      );
      throw new UnauthorizedException(
        `Contraseña incorrecta. Intentos fallidos: ${cuenta.intentoFallidos}/${MAX_INTENTOS}`,
      );
    }

    if (!cuenta.rol) {
      throw new UnauthorizedException('La cuenta no tiene un rol asignado. Contacta al administrador.');
    }
    if (cuenta.rol.nombreRol === TipoRol.ESTUDIANTE && !cuenta.estudianteId) {
      throw new UnauthorizedException('La cuenta de estudiante no está vinculada a ninguna ficha.');
    }

    cuenta.intentoFallidos = 0;
    cuenta.bloqueadoHasta = null;
    await this.cuentaRepository.save(cuenta);

    await this.registrarLog(
      EventoAcceso.INGRESO,
      { cuenta, email: this.identificadorDe(cuenta), ip, browser },
      true,
    );

    const usuario = this.aSesion(cuenta);
    return {
      message: cuenta.debeCambiarPassword
        ? 'Inicio de sesión exitoso. Debes cambiar tu contraseña temporal antes de continuar.'
        : 'Inicio de sesion exitoso',
      access_token: this.firmarToken(cuenta),
      usuario,
      profesor: usuario,
    };
  }

  /**
   * Cambio de contraseña de la propia cuenta. Es el paso obligatorio tras un restablecimiento del ADMIN:
   * exige la contraseña actual (la temporal), valida la política, quita la condición de cambio obligatorio,
   * invalida todos los tokens anteriores y devuelve un token nuevo para seguir usando el sistema.
   */
  async cambiarPassword(dto: CambiarPasswordDto, user: JwtPayload, ip: string, browser: string) {
    const cuenta = await this.cuentaRepository.findOne({ where: { id: user.sub }, relations: { rol: true } });
    if (!cuenta || cuenta.activo === false || !cuenta.rol) {
      throw new UnauthorizedException('La cuenta ya no está disponible');
    }
    if (cuenta.bloqueadoHasta && new Date() < new Date(cuenta.bloqueadoHasta)) {
      throw new ForbiddenException('La cuenta está temporalmente bloqueada por múltiples intentos fallidos. Intente más tarde.');
    }

    if (!(await bcrypt.compare(dto.passwordActual, cuenta.passwordHash))) {
      cuenta.intentoFallidos += 1;
      if (cuenta.intentoFallidos >= MAX_INTENTOS) {
        cuenta.bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60_000);
      }
      await this.cuentaRepository.save(cuenta);
      await this.registrarLog(
        cuenta.bloqueadoHasta ? EventoAcceso.CUENTA_BLOQUEADA : EventoAcceso.INTENTO_FALLIDO,
        { cuenta, email: this.identificadorDe(cuenta), ip, browser },
      );
      throw new BadRequestException(
        `La contraseña actual es incorrecta. Intentos fallidos: ${cuenta.intentoFallidos}/${MAX_INTENTOS}`,
      );
    }

    if (dto.passwordNueva !== dto.confirmacion) {
      throw new BadRequestException('La confirmación no coincide con la nueva contraseña.');
    }
    if (dto.passwordNueva === dto.passwordActual) {
      throw new BadRequestException('La nueva contraseña debe ser distinta de la actual.');
    }
    const politica = evaluarPassword(dto.passwordNueva, {
      email: cuenta.email ?? cuenta.usuario ?? undefined,
      nombre: cuenta.nombre ?? undefined,
      apellido: cuenta.apellido ?? undefined,
    });
    if (politica.errores.length > 0) throw new BadRequestException(politica.errores);

    await this.aplicarNuevaPassword(cuenta, dto.passwordNueva, { debeCambiar: false });
    await this.registrarLog(EventoAcceso.PASSWORD_CAMBIADA, {
      cuenta,
      email: this.identificadorDe(cuenta),
      ip,
      browser,
    });

    return {
      message: 'Contraseña actualizada correctamente.',
      access_token: this.firmarToken(cuenta),
      usuario: this.aSesion(cuenta),
    };
  }

  async logout(user: JwtPayload, ip: string, browser: string) {
    await this.registrarLog(
      EventoAcceso.SALIDA,
      { cuenta: { id: user.sub, usuario: user.email, rol: user.rol }, ip, browser },
      true,
    );
    return { message: 'Sesión cerrada', salidaRegistrada: true };
  }

  async me(user: JwtPayload) {
    const cuenta = await this.cuentaRepository.findOne({
      where: { id: user.sub },
      relations: { rol: true },
    });
    if (!cuenta || cuenta.activo === false) {
      throw new UnauthorizedException('La cuenta ya no está disponible');
    }
    return this.aSesion(cuenta);
  }


  async listarLogs(query: LogsQueryDto) {
    const pagina = query.pagina ?? 1;
    const tamano = query.tamano ?? 25;
    const orden = query.orden === 'ASC' ? 'ASC' : 'DESC';

    const qb = this.logAccesoRepository.createQueryBuilder('l');
    if (query.evento) qb.andWhere('l.evento = :evento', { evento: query.evento });
    if (query.usuario) {
      qb.andWhere(`COALESCE(l.usuario, l.email) ILIKE :usuario ESCAPE '\\'`, {
        usuario: `%${escaparLike(query.usuario)}%`,
      });
    }
    const [filas, total] = await qb
      .orderBy('l.fechaHora', orden)
      .addOrderBy('l.id', orden)
      .skip((pagina - 1) * tamano)
      .take(tamano)
      .getManyAndCount();

    return {
      items: filas.map((l) => ({
        id: l.id,
        evento: l.evento,
        usuario: l.usuario ?? l.email ?? null,
        rol: l.rol ?? null,
        objetivo: l.objetivo ?? null,
        ip: l.ip,
        browser: l.browser,
        fechaHora: l.fechaHora instanceof Date ? l.fechaHora.toISOString() : l.fechaHora,
      })),
      total,
      pagina,
      tamano,
      totalPaginas: Math.max(1, Math.ceil(total / tamano)),
    };
  }


  private async guardarCuenta(datos: {
    nombre: string;
    apellido: string;
    email?: string | null;
    usuario?: string | null;
    password: string;
    rolId: number;
    estudianteId?: number;
    debeCambiarPassword?: boolean;
  }): Promise<Profesor> {
    const cuenta = this.cuentaRepository.create({
      nombre: datos.nombre,
      apellido: datos.apellido,
      nombreCompleto: `${datos.nombre} ${datos.apellido}`.trim(),
      email: datos.email ?? null,
      usuario: datos.usuario ?? null,
      passwordHash: await bcrypt.hash(datos.password, SALT_ROUNDS),
      rolId: datos.rolId,
      estudianteId: datos.estudianteId ?? null,
      debeCambiarPassword: datos.debeCambiarPassword ?? false,
      passwordActualizadaEn: new Date(),
      activo: true,
    });
    try {
      return await this.cuentaRepository.save(cuenta);
    } catch (e) {
      const err = e as { code?: string; detail?: string };
      if (err.code === '23505') {
        const detalle = err.detail ?? '';
        if (detalle.includes('estudianteId')) throw new ConflictException('Este estudiante ya tiene un usuario.');
        if (detalle.includes('usuario')) throw new ConflictException('Ese nombre de usuario ya está en uso. Elige otro.');
        throw new BadRequestException('El correo ya está registrado');
      }
      throw e;
    }
  }

  /** Guarda un hash nuevo e invalida sesiones previas (tokenVersion++). Nunca registra la contraseña. */
  private async aplicarNuevaPassword(cuenta: Profesor, password: string, opciones: { debeCambiar: boolean }) {
    cuenta.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    cuenta.debeCambiarPassword = opciones.debeCambiar;
    cuenta.tokenVersion = (cuenta.tokenVersion ?? 0) + 1;
    cuenta.passwordActualizadaEn = new Date();
    cuenta.intentoFallidos = 0;
    cuenta.bloqueadoHasta = null;
    await this.cuentaRepository.save(cuenta);
  }

  /** Correo (ADMIN/PROFESOR) o usuario (ESTUDIANTE): lo que la persona escribe para ingresar. */
  private identificadorDe(c: Pick<Profesor, 'email' | 'usuario'>): string {
    return c.usuario ?? c.email ?? '';
  }

  private firmarToken(cuenta: Profesor & { rol: { nombreRol: TipoRol } }): string {
    const payload: JwtPayload = {
      sub: cuenta.id,
      email: this.identificadorDe(cuenta),
      rol: cuenta.rol.nombreRol,
      estudianteId: cuenta.estudianteId ?? null,
      tv: cuenta.tokenVersion ?? 0,
      cpw: !!cuenta.debeCambiarPassword,
    };
    return this.jwtService.sign(payload);
  }

  private aSesion(
    c: Pick<Profesor, 'id' | 'nombreCompleto' | 'apellido' | 'email' | 'usuario' | 'estudianteId'> & {
      debeCambiarPassword?: boolean;
      rol?: { nombreRol: TipoRol } | null;
    },
  ) {
    return {
      id: c.id,
      nombre: c.nombreCompleto,
      apellido: c.apellido ?? null,
      email: this.identificadorDe(c),
      usuario: c.usuario ?? null,
      rol: c.rol?.nombreRol as TipoRol,
      estudianteId: c.estudianteId ?? null,
      debeCambiarPassword: !!c.debeCambiarPassword,
    };
  }

  private async registrarLog(
    evento: EventoAcceso,
    datos: {
      cuenta?: { id: number; usuario?: string | null; rol?: unknown } | null;
      email?: string | null;
      objetivo?: string | null;
      ip: string;
      browser: string;
    },
    estricto = false,
  ) {
    const c = datos.cuenta;
    const rol = typeof c?.rol === 'string' ? c.rol : (c?.rol as { nombreRol?: string } | null | undefined)?.nombreRol ?? null;
    return this.auditoria.registrar(
      evento,
      {
        cuenta: c ? { id: c.id, usuario: c.usuario ?? datos.email ?? null, rol } : null,
        usuario: datos.email ?? null,
        objetivo: datos.objetivo ?? null,
        ip: datos.ip,
        browser: datos.browser,
      },
      estricto,
    );
  }
}
