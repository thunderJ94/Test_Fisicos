import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isIP } from 'node:net';

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
/** Tiempo máximo de espera a Cloudflare. Si se agota, el acceso se deniega. */
export const TURNSTILE_TIMEOUT_MS = 5_000;
/** Cloudflare documenta un máximo de 2048 caracteres por token. */
const MAX_TOKEN_LENGTH = 2048;
const ACCION_POR_DEFECTO = 'login';

interface SiteverifyResponse {
  success?: boolean;
  'error-codes'?: string[];
  hostname?: string;
  action?: string;
  challenge_ts?: string;
}

/** Errores que indican un problema de configuración del servidor (no del usuario). */
const ERRORES_DE_CONFIGURACION = new Set(['missing-input-secret', 'invalid-input-secret']);
/** Errores que indican un token que el usuario debe volver a generar. */
const ERRORES_DE_TOKEN = new Set([
  'missing-input-response',
  'invalid-input-response',
  'timeout-or-duplicate',
  'bad-request',
]);

const MSG_REINTENTAR = 'No se pudo verificar que eres una persona. Completa la verificación de nuevo.';
const MSG_NO_DISPONIBLE = 'El servicio de verificación no está disponible. Inténtalo de nuevo en unos minutos.';

/**
 * Valida en servidor el token de Cloudflare Turnstile (siteverify).
 *
 * Política "fail closed": cualquier fallo (token ausente/inválido/expirado/reutilizado, hostname o acción
 * distintos, Cloudflare caído, timeout, secret ausente o incorrecta) lanza una excepción y el login se deniega.
 * No existe ningún modo simulado ni omisión por variables de entorno ausentes.
 *
 * Variables:
 *  - TURNSTILE_SECRET_KEY (obligatoria)
 *  - TURNSTILE_EXPECTED_HOSTNAME (opcional; si se define, el token debe haberse emitido para ese hostname)
 *  - TURNSTILE_EXPECTED_ACTION (opcional; por defecto "login", que es la acción que fija el widget)
 */
@Injectable()
export class TurnstileService implements OnModuleInit {
  private readonly logger = new Logger(TurnstileService.name);

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    if (!this.secret) {
      this.logger.error(
        'TURNSTILE_SECRET_KEY no está configurada: el inicio de sesión será rechazado hasta que se defina.',
      );
    }
    if (!this.hostnameEsperado) {
      this.logger.warn(
        'TURNSTILE_EXPECTED_HOSTNAME no está definido: no se restringe el hostname de los tokens. Se recomienda definirlo en producción.',
      );
    }
  }

  private get secret(): string | undefined {
    const valor = this.config.get<string>('TURNSTILE_SECRET_KEY')?.trim();
    return valor ? valor : undefined;
  }

  private get hostnameEsperado(): string | undefined {
    const valor = this.config.get<string>('TURNSTILE_EXPECTED_HOSTNAME')?.trim().toLowerCase();
    return valor ? valor : undefined;
  }

  private get accionEsperada(): string {
    return this.config.get<string>('TURNSTILE_EXPECTED_ACTION')?.trim() || ACCION_POR_DEFECTO;
  }

  /** Lanza una excepción HTTP si el token no es válido. Si retorna, el token fue aceptado por Cloudflare. */
  async verificar(token: string | undefined, ip?: string): Promise<void> {
    const secret = this.secret;
    if (!secret) {
      this.logger.error('Verificación rechazada: falta TURNSTILE_SECRET_KEY.');
      throw new ServiceUnavailableException(MSG_NO_DISPONIBLE);
    }

    if (typeof token !== 'string' || token.trim().length === 0 || token.length > MAX_TOKEN_LENGTH) {
      throw new BadRequestException(MSG_REINTENTAR);
    }

    const cuerpo = new URLSearchParams({ secret, response: token });
    if (ip && isIP(ip)) cuerpo.set('remoteip', ip);

    let resultado: SiteverifyResponse;
    try {
      const res = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: cuerpo,
        signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
      });
      if (!res.ok) {
        this.logger.error(`Cloudflare siteverify respondió HTTP ${res.status}.`);
        throw new ServiceUnavailableException(MSG_NO_DISPONIBLE);
      }
      resultado = (await res.json()) as SiteverifyResponse;
    } catch (e) {
      if (e instanceof ServiceUnavailableException) throw e;
      const motivo = e instanceof Error ? e.name : 'desconocido';
      this.logger.error(`No se pudo contactar con Cloudflare siteverify (${motivo}).`);
      throw new ServiceUnavailableException(MSG_NO_DISPONIBLE);
    }

    if (!resultado || resultado.success !== true) {
      const codigos = Array.isArray(resultado?.['error-codes']) ? resultado['error-codes']! : [];
      if (codigos.some((c) => ERRORES_DE_CONFIGURACION.has(c))) {
        this.logger.error(`Cloudflare rechazó la configuración de Turnstile (${codigos.join(', ')}).`);
        throw new ServiceUnavailableException(MSG_NO_DISPONIBLE);
      }
      if (codigos.includes('internal-error')) {
        this.logger.error('Cloudflare devolvió internal-error.');
        throw new ServiceUnavailableException(MSG_NO_DISPONIBLE);
      }
      this.logger.warn(
        `Token Turnstile rechazado (${codigos.filter((c) => ERRORES_DE_TOKEN.has(c)).join(', ') || codigos.join(', ') || 'sin código'}).`,
      );
      throw new BadRequestException(MSG_REINTENTAR);
    }

    const hostEsperado = this.hostnameEsperado;
    if (hostEsperado && resultado.hostname?.toLowerCase() !== hostEsperado) {
      this.logger.warn('Token Turnstile emitido para un hostname no permitido.');
      throw new BadRequestException(MSG_REINTENTAR);
    }

    if (resultado.action !== this.accionEsperada) {
      this.logger.warn('Token Turnstile emitido para una acción distinta a la esperada.');
      throw new BadRequestException(MSG_REINTENTAR);
    }
  }
}
