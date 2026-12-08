import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { EstadoSolicitud } from '../entities/solicitud-recuperacion.entity.js';

export class SolicitudesQueryDto {
  @ApiPropertyOptional({ enum: EstadoSolicitud, description: 'Si se omite, devuelve todas' })
  @IsOptional()
  @IsEnum(EstadoSolicitud)
  estado?: EstadoSolicitud;
}
