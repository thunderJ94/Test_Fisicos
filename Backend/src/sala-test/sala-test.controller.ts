import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SalaTestService } from './sala-test.service.js';
import { CreateSalaTestDto } from './dto/create-sala-test.dto.js';
import { UpdateSalaTestDto } from './dto/update-sala-test.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Salas de test')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
@Controller('sala-test')
export class SalaTestController {
  constructor(private readonly salaTestService: SalaTestService) {}

  @Post()
  @ApiOperation({ summary: 'Crea una sala de test para uno de tus cursos' })
  create(@Body() dto: CreateSalaTestDto, @CurrentUser() user: JwtPayload) {
    return this.salaTestService.create(dto, user);
  }

  @Get('curso/:cursoId')
  @ApiOperation({ summary: 'Salas abiertas de un curso' })
  findAllByCurso(@Param('cursoId', ParseIntPipe) cursoId: number, @CurrentUser() user: JwtPayload) {
    return this.salaTestService.findAllByCurso(cursoId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una sala con sus participaciones' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.salaTestService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Renombra la sala' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSalaTestDto, @CurrentUser() user: JwtPayload) {
    return this.salaTestService.update(id, dto, user);
  }

  @Patch(':id/cerrar')
  @ApiOperation({ summary: 'Cierra la sala (baja lógica: ya no admite registros ni aparece en listados)' })
  cerrarSala(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.salaTestService.cerrarSala(id, user);
  }
}
