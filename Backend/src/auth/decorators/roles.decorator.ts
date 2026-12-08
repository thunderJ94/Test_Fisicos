import { SetMetadata } from '@nestjs/common';
import { TipoRol } from '../../rol/entities/rol.entity.js';

export const ROLES_KEY = 'roles';

/**
 * Restringe un endpoint (o todo un controller) a los roles indicados.
 * Seguro por defecto: un endpoint sin @Roles ni @Public responde 403.
 *
 *   @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
 */
export const Roles = (...roles: TipoRol[]) => SetMetadata(ROLES_KEY, roles);
