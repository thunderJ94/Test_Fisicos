import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../decorators/roles.decorator.js';
import { IS_PUBLIC_KEY } from '../../decorators/public.decorator.js';
import { TipoRol } from '../../../rol/entities/rol.entity.js';
import type { JwtPayload } from '../../interfaces/jwt-payload.interface.js';

/**
 * Guard global (APP_GUARD, se ejecuta después de JwtAuthGuard).
 * Deniega por defecto: todo endpoint no público debe declarar @Roles(...).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const objetivos = [context.getHandler(), context.getClass()];

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, objetivos)) return true;

    const rolesRequeridos = this.reflector.getAllAndOverride<TipoRol[]>(ROLES_KEY, objetivos);
    if (!rolesRequeridos || rolesRequeridos.length === 0) {
      throw new ForbiddenException('Endpoint sin roles declarados: acceso denegado');
    }

    const usuario = context.switchToHttp().getRequest<{ user?: JwtPayload }>().user;
    if (!usuario || !rolesRequeridos.includes(usuario.rol)) {
      throw new ForbiddenException(
        `Acceso denegado: se requiere rol ${rolesRequeridos.join(' o ')}`,
      );
    }
    return true;
  }
}
