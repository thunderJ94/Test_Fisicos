import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventoAcceso, LogAcceso } from './entities/log-acceso.entity.js';

/** Mensaje genérico para el cliente cuando el registro obligatorio de auditoría no pudo guardarse. */
export const MSG_AUDITORIA_NO_DISPONIBLE =
  'No se pudo completar la operación porque el registro de seguridad no está disponible. Inténtalo de nuevo en unos minutos.';

export interface DatosAuditoria {
  /** Cuenta que ejecuta la acción (instantánea: no se consulta después). */
  cuenta?: { id: number; usuario?: string | null; rol?: string | null } | null;
  /** Identificador intentado, cuando no hay cuenta (p. ej. login contra un usuario inexistente). */
  usuario?: string | null;
  /** Cuenta afectada (acciones administrativas). */
  objetivo?: string | null;
  ip: string;
  browser: string;
}

/** Punto único de escritura del historial de auditoría. Nunca recibe contraseñas ni tokens. */
@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(@InjectRepository(LogAcceso) private readonly repo: Repository<LogAcceso>) {}

  /**
   * @param estricto true → si no se pudo guardar, lanza ServiceUnavailableException (503) con un mensaje genérico:
   *                 el llamador NO debe afirmar que quedó registrado ni entregar credenciales (JWT). El detalle
   *                 técnico solo va al log del servidor, nunca a la respuesta.
   *                 false → solo lo registra en el log del servidor (no bloquea el inicio de sesión).
   * @returns true si el evento quedó guardado.
   */
  async registrar(evento: EventoAcceso, datos: DatosAuditoria, estricto = false): Promise<boolean> {
    try {
      const usuario = datos.cuenta?.usuario ?? datos.usuario ?? null;
      await this.repo.save(
        this.repo.create({
          profesorId: datos.cuenta?.id ?? null,
          usuario: usuario?.slice(0, 150) ?? null,
          email: usuario?.slice(0, 150) ?? null,
          rol: datos.cuenta?.rol ?? null,
          objetivo: datos.objetivo?.slice(0, 150) ?? null,
          ip: datos.ip?.slice(0, 45) ?? null,
          browser: datos.browser,
          evento,
          fechaHora: new Date(),
        }),
      );
      return true;
    } catch (e) {
      const err = e as { name?: string; code?: string; message?: string };
      this.logger.error(
        `No se pudo registrar el evento ${evento} (${err.name ?? 'Error'}${err.code ? ` ${err.code}` : ''}): ${err.message ?? 'sin detalle'}`,
      );
      if (estricto) throw new ServiceUnavailableException(MSG_AUDITORIA_NO_DISPONIBLE);
      return false;
    }
  }
}
