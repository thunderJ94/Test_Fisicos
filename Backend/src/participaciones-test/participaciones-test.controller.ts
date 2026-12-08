import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ParticipacionesService } from './participaciones-test.service.js';
import { CreateParticipacionesTestDto } from './dto/create-participaciones-test.dto.js';
import { UpdateParticipacionesTestDto } from './dto/update-participaciones-test.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Participaciones (notas)')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
@Controller('participaciones-test')
export class ParticipacionesTestController {
  constructor(private readonly participacionesService: ParticipacionesService) {}

  @Post()
  @ApiOperation({
    summary: 'Registra el resultado de un estudiante en una sala (calcula VO2 máx y valoración)',
    description: 'Si el estudiante ya tenía resultado en esa sala, lo reemplaza.',
  })
  registrar(@Body() dto: CreateParticipacionesTestDto, @CurrentUser() user: JwtPayload) {
    return this.participacionesService.registrarPrueba(dto, user);
  }

  @Get('sala/:salaId')
  @ApiOperation({ summary: 'Resultados de una sala' })
  obtenerPorSala(@Param('salaId', ParseIntPipe) salaId: number, @CurrentUser() user: JwtPayload) {
    return this.participacionesService.obtenerPorSala(salaId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una participación' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.participacionesService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Corrige las mediciones y recalcula VO2 máx / valoración' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateParticipacionesTestDto, @CurrentUser() user: JwtPayload) {
    return this.participacionesService.update(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Elimina una participación' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.participacionesService.remove(id, user);
  }
}
