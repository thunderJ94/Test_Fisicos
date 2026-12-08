import { Controller, Get, Header, Param, ParseIntPipe, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { EstadisticasService } from './estadisticas.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Estadísticas y reportes')
@ApiBearerAuth()
@Controller('estadisticas')
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  @Roles(TipoRol.ADMIN)
  @Get('generales')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Estadísticas generales del rendimiento escolar, solo de cursos activos (solo ADMIN)' })
  generales() {
    return this.estadisticasService.obtenerGenerales();
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @Get('curso/:salaId')
  @ApiOperation({ summary: 'Resumen estadístico de una sala de test' })
  resumenSala(@Param('salaId', ParseIntPipe) salaId: number, @CurrentUser() user: JwtPayload) {
    return this.estadisticasService.obtenerResumenSala(salaId, user);
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @Get('curso/:salaId/pdf')
  @ApiOperation({ summary: 'Descarga el reporte PDF de una sala de test' })
  @ApiProduces('application/pdf')
  async pdfSala(
    @Param('salaId', ParseIntPipe) salaId: number,
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { buffer, nombre } = await this.estadisticasService.generarReportePdfSala(salaId, user);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${nombre}"`,
    });
    return new StreamableFile(buffer);
  }
}
