import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rate_limit';
export const SKIP_RATE_LIMIT_KEY = 'skip_rate_limit';

export interface RateLimitOpciones {
  /** Nombre del cubo (se combina con la IP). */
  cubo: string;
  max: number;
  ventanaMs: number;
}

/** Límite adicional (más estricto) para un endpoint o controlador, además del límite general por IP. */
export const RateLimit = (opciones: RateLimitOpciones) => SetMetadata(RATE_LIMIT_KEY, opciones);
/** Excluye el endpoint del límite general (p. ej. health checks de Render). */
export const SkipRateLimit = () => SetMetadata(SKIP_RATE_LIMIT_KEY, true);
