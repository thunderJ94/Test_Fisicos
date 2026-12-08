import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { EventoAcceso, LogAcceso } from './entities/log-acceso.entity.js';
import { EstadoSolicitud, SolicitudRecuperacion } from './entities/solicitud-recuperacion.entity.js';
import { RateLimitService } from './rate-limit/rate-limit.service.js';
import { AuditoriaService } from './auditoria.service.js';
import { generarPasswordTemporal } from './utils/password-temporal.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';
import type { SolicitarRecuperacionDto } from './dto/solicitar-recuperacion.dto.js';

const SALT_ROUNDS = 10;
const VENTANA_MS = 15 * 60_000;
const MAX_POR_IP = 5;
const MAX_POR_USUARIO = 3;

/** Mismo texto exista o no la cuenta: no se revela qué usuarios están registrados. */
const MENSAJE_SOLICITUD =
  'Si el usuario corresponde a un profesor registrado, tu solicitud fue enviada al administrador. ' +
  'Él restablecerá tu contraseña y te la comunicará. Mientras tanto no necesitas volver a enviar la solicitud.';

/**
 * Recuperación de contraseña de PROFESORES gestionada por el ADMIN.
 *  - El profesor solo REGISTRA una solicitud (endpoint público, con límite de intentos).
 *  - El ADMIN la restablece: se genera una contraseña temporal aleatoria que se devuelve UNA sola vez
 *    en la respuesta HTTP. En BD solo queda su hash bcrypt; no se guarda en texto plano, ni en la
 *    solicitud, ni en logs, ni en notificaciones.
 */
@Injectable()
export class RecuperacionService {
  private readonly logger = new Logger(RecuperacionService.name);

  constructor(
    @InjectRepository(Profesor) private readonly cuentas: Repository<Profesor>,
    @InjectRepository(SolicitudRecuperacion) private readonly solicitudes: Repository<SolicitudRecuperacion>,
    @InjectRepository(LogAcceso) private readonly logs: Repository<LogAcceso>,
    private readonly rateLimit: RateLimitService,
    private readonly auditoria: AuditoriaService,
  ) {}


  async solicitar(dto: SolicitarRecuperacionDto, ip: string, browser: string) {
    this.rateLimit.consumir(`recuperacion:ip:${ip}`, MAX_POR_IP, VENTANA_MS);
    this.rateLimit.consumir(`recuperacion:usuario:${dto.identificador}`, MAX_POR_USUARIO, VENTANA_MS);

    const cuenta = await this.cuentas.findOne({
      where: { email: dto.identificador },
      relations: { rol: true },
    });
    if (!cuenta || cuenta.activo === false || cuenta.rol?.nombreRol !== TipoRol.PROFESOR) {
      return { message: MENSAJE_SOLICITUD };
    }

    const pendiente = await this.solicitudes.findOne({
      where: { profesorId: cuenta.id, estado: EstadoSolicitud.PENDIENTE },
    });
    if (pendiente) return { message: MENSAJE_SOLICITUD };

    try {
      await this.solicitudes.save(
        this.solicitudes.create({ profesorId: cuenta.id, ipSolicitud: ip?.slice(0, 45) ?? null }),
      );
    } catch (e) {
      if ((e as { code?: string }).code !== '23505') throw e;
      return { message: MENSAJE_SOLICITUD };
    }
    await this.auditar(EventoAcceso.SOLICITUD_RECUPERACION, cuenta.id, cuenta.email, ip, browser);
    return { message: MENSAJE_SOLICITUD };
  }


  async listar(estado?: EstadoSolicitud) {
    const filas = await this.solicitudes.find({
      where: estado ? { estado } : {},
      relations: { profesor: true, resueltaPor: true },
      order: { fechaSolicitud: 'DESC' },
      take: 200,
    });
    return filas.map((s) => ({
      id: s.id,
      estado: s.estado,
      profesorId: s.profesorId,
      profesor: s.profesor?.nombreCompleto ?? '—',
      usuario: s.profesor?.email ?? null,
      fechaSolicitud: s.fechaSolicitud,
      fechaResolucion: s.fechaResolucion,
      resueltaPor: s.resueltaPor?.nombreCompleto ?? null,
    }));
  }

  async contarPendientes() {
    return { pendientes: await this.solicitudes.count({ where: { estado: EstadoSolicitud.PENDIENTE } }) };
  }

  /** Restablece la contraseña del profesor dueño de una solicitud PENDIENTE. */
  async restablecerPorSolicitud(solicitudId: number, admin: JwtPayload, ip: string, browser: string) {
    const solicitud = await this.solicitudes.findOne({ where: { id: solicitudId } });
    if (!solicitud) throw new NotFoundException(`La solicitud ${solicitudId} no existe`);
    if (solicitud.estado !== EstadoSolicitud.PENDIENTE) {
      throw new ConflictException('Esta solicitud ya fue gestionada.');
    }
    return this.restablecerProfesor(solicitud.profesorId, admin, ip, browser);
  }

  /**
   * Genera una contraseña temporal para un PROFESOR (a partir de una solicitud o directamente desde
   * la lista de profesores). La respuesta es la ÚNICA vez que la contraseña existe en claro.
   */
  async restablecerProfesor(profesorId: number, admin: JwtPayload, ip: string, browser: string) {
    const profesor = await this.cuentas.findOne({ where: { id: profesorId }, relations: { rol: true } });
    if (!profesor || profesor.rol?.nombreRol !== TipoRol.PROFESOR) {
      throw new NotFoundException(`El profesor con ID ${profesorId} no fue encontrado`);
    }
    if (profesor.activo === false) {
      throw new BadRequestException('La cuenta del profesor está desactivada. Actívala antes de restablecer su contraseña.');
    }

    const passwordTemporal = generarPasswordTemporal({
      email: profesor.usuario ?? profesor.email ?? undefined,
      nombre: profesor.nombre ?? undefined,
      apellido: profesor.apellido ?? undefined,
    });
    const hash = await bcrypt.hash(passwordTemporal, SALT_ROUNDS);
    const ahora = new Date();

    await this.cuentas.manager.transaction(async (tx) => {
      await tx.update(Profesor, profesor.id, {
        passwordHash: hash,
        debeCambiarPassword: true,
        tokenVersion: (profesor.tokenVersion ?? 0) + 1,
        passwordActualizadaEn: ahora,
        intentoFallidos: 0,
        bloqueadoHasta: null,
      });
      await tx.update(
        SolicitudRecuperacion,
        { profesorId: profesor.id, estado: EstadoSolicitud.PENDIENTE },
        { estado: EstadoSolicitud.RESTABLECIDA, resueltaPorId: admin.sub, fechaResolucion: ahora },
      );
    });

    await this.auditar(EventoAcceso.PASSWORD_RESTABLECIDA_ADMIN, admin.sub, profesor.usuario ?? profesor.email, ip, browser, admin);
    this.logger.log(`Contraseña del profesor #${profesor.id} restablecida por el ADMIN #${admin.sub}`);

    return {
      tipo: 'restablecimiento' as const,
      profesor: { id: profesor.id, nombre: profesor.nombreCompleto, usuario: profesor.usuario ?? profesor.email },
      passwordTemporal,
      aviso: 'Esta contraseña se muestra una sola vez y no se puede volver a consultar.',
    };
  }

  async rechazar(solicitudId: number, admin: JwtPayload, ip: string, browser: string) {
    const solicitud = await this.solicitudes.findOne({ where: { id: solicitudId }, relations: { profesor: true } });
    if (!solicitud) throw new NotFoundException(`La solicitud ${solicitudId} no existe`);
    if (solicitud.estado !== EstadoSolicitud.PENDIENTE) {
      throw new ConflictException('Esta solicitud ya fue gestionada.');
    }
    solicitud.estado = EstadoSolicitud.RECHAZADA;
    solicitud.resueltaPorId = admin.sub;
    solicitud.fechaResolucion = new Date();
    await this.solicitudes.save(solicitud);
    await this.auditar(EventoAcceso.SOLICITUD_RECHAZADA, admin.sub, solicitud.profesor?.usuario ?? solicitud.profesor?.email ?? null, ip, browser, admin);
    return { message: 'Solicitud rechazada.' };
  }


  /** `cuentaId`: quien actúa; `afectado`: cuenta objetivo. La contraseña NUNCA se escribe en el log. */
  private async auditar(evento: EventoAcceso, cuentaId: number, afectado: string | null, ip: string, browser: string, actor?: JwtPayload) {
    const esAccionAdmin = evento === EventoAcceso.PASSWORD_RESTABLECIDA_ADMIN || evento === EventoAcceso.SOLICITUD_RECHAZADA;
    await this.auditoria.registrar(evento, {
      cuenta: { id: cuentaId, usuario: actor?.email ?? (esAccionAdmin ? null : afectado), rol: actor?.rol ?? null },
      objetivo: esAccionAdmin ? afectado : null,
      ip,
      browser,
    });
  }
}
