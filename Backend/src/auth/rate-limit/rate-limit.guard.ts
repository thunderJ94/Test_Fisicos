import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { RateLimitService } from './rate-limit.service.js';
import { RATE_LIMIT_KEY, SKIP_RATE_LIMIT_KEY, type RateLimitOpciones } from './rate-limit.decorator.js';
import { obtenerOrigen } from '../../common/http/client-origin.js';

/**
 * Guard GLOBAL (se ejecuta antes que la autenticación): protege cualquier ruta, también las administrativas
 * y las públicas, con un límite general por IP + el límite específico declarado con @RateLimit().
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly maxGeneral: number;

  constructor(
    private readonly limitador: RateLimitService,
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.maxGeneral = Number(config.get<string>('RATE_LIMIT_GENERAL_MAX') ?? 300);
  }

  canActivate(context: ExecutionContext): boolean {
    const objetivos = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(SKIP_RATE_LIMIT_KEY, objetivos)) return true;

    const { ip } = obtenerOrigen(context.switchToHttp().getRequest<Request>());
    this.limitador.consumir(`general:${ip}`, this.maxGeneral, 60_000);

    const especifico = this.reflector.getAllAndOverride<RateLimitOpciones>(RATE_LIMIT_KEY, objetivos);
    if (especifico) this.limitador.consumir(`${especifico.cubo}:${ip}`, especifico.max, especifico.ventanaMs);
    return true;
  }
}
