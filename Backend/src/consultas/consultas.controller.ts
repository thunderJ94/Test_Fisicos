import { Controller, Get, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ConsultasService } from './consultas.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

/** Acceso EXCLUSIVO del rol ESTUDIANTE a su propia información. */
@ApiTags('Consultas (ESTUDIANTE)')
@ApiBearerAuth()
@Roles(TipoRol.ESTUDIANTE)
@Controller('consultas')
export class ConsultasController {
  constructor(private readonly consultasService: ConsultasService) {}

  @Get('mis-calificaciones')
  @ApiOperation({ summary: 'Mis calificaciones: ficha básica, resumen y resultados de cada prueba' })
  misCalificaciones(@CurrentUser() user: JwtPayload) {
    return this.consultasService.misCalificaciones(user);
  }

  @Get('mi-reporte-pdf')
  @ApiOperation({ summary: 'Descarga mi reporte personal en PDF' })
  @ApiProduces('application/pdf')
  async miReportePdf(@CurrentUser() user: JwtPayload, @Res({ passthrough: true }) res: Response) {
    const { buffer, nombre } = await this.consultasService.miReportePdf(user);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${nombre}"`,
    });
    return new StreamableFile(buffer);
  }
}
