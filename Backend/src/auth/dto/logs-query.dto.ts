import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { EventoAcceso } from '../entities/log-acceso.entity.js';

export class LogsQueryDto {
  @ApiPropertyOptional({ enum: EventoAcceso, example: EventoAcceso.INGRESO })
  @IsOptional()
  @IsEnum(EventoAcceso)
  evento?: EventoAcceso;

  @ApiPropertyOptional({ example: 'carlos', description: 'Filtra por nombre de usuario (contiene)' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  usuario?: string;

  @ApiPropertyOptional({ enum: ['DESC', 'ASC'], default: 'DESC', description: 'Orden cronológico' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase() : value))
  @IsIn(['DESC', 'ASC'])
  orden?: 'DESC' | 'ASC';

  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  pagina?: number;

  @ApiPropertyOptional({ example: 25, default: 25, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  tamano?: number;
}
