import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InsigniasService } from './insignias.service.js';
import { AccessService } from '../common/access/access.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Insignias')
@ApiBearerAuth()
@Controller('insignias')
export class InsigniasController {
  constructor(
    private readonly insigniasService: InsigniasService,
    private readonly access: AccessService,
  ) {}

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR, TipoRol.ESTUDIANTE)
  @Get('catalogo')
  @ApiOperation({ summary: 'Catálogo de insignias y cómo se ganan' })
  catalogo() {
    return this.insigniasService.catalogo();
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @Get('estudiante/:id')
  @ApiOperation({ summary: 'Insignias ganadas por un estudiante de tus cursos' })
  async deEstudiante(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    await this.access.assertEstudiante(id, user);
    return this.insigniasService.listarDeEstudiante(id);
  }
}
