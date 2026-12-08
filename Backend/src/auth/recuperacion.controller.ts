import { Controller, Header, HttpCode, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RecuperacionService } from './recuperacion.service.js';
import { Roles } from './decorators/roles.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { obtenerOrigen } from '../common/http/client-origin.js';
import { RateLimit } from './rate-limit/rate-limit.decorator.js';

const origen = obtenerOrigen;

/** Restablecimiento directo de credenciales de profesores por el ADMIN. */
@ApiTags('Recuperación de contraseña (ADMIN)')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN)
@RateLimit({ cubo: 'admin-recuperacion', max: 30, ventanaMs: 60_000 })
@Controller('recuperacion')
export class RecuperacionController {
  constructor(private readonly recuperacion: RecuperacionService) {}

  @Post('profesores/:id/restablecer')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Genera una contraseña temporal para un profesor sin necesidad de solicitud previa',
    description: 'Igual que restablecer una solicitud; también resuelve la solicitud pendiente del profesor si existe.',
  })
  restablecerProfesor(@Param('id', ParseIntPipe) id: number, @CurrentUser() admin: JwtPayload, @Req() req: Request) {
    const { ip, browser } = origen(req);
    return this.recuperacion.restablecerProfesor(id, admin, ip, browser);
  }
}
