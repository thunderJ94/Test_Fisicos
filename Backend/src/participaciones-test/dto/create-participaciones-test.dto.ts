import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsPositive, Max, Min } from 'class-validator';

export enum TipoPrueba {
  ROCKPORT = 'ROCKPORT',
  COOPER = 'COOPER',
}

export class CreateParticipacionesTestDto {
  @ApiProperty({ example: 1, description: 'idSala (sala abierta)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  salaId: number;

  @ApiProperty({ example: 1, description: 'idEstudiante (debe pertenecer al curso de la sala)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  estudianteId: number;

  @ApiProperty({ enum: TipoPrueba, example: TipoPrueba.COOPER })
  @IsEnum(TipoPrueba, { message: 'tipoPrueba debe ser ROCKPORT o COOPER' })
  tipoPrueba: TipoPrueba;

  @ApiPropertyOptional({ example: 840, description: 'ROCKPORT: tiempo de la caminata en segundos' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  tiempoSegundos?: number;

  @ApiPropertyOptional({ example: 2450, description: 'COOPER: metros recorridos en 12 minutos' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  distanciaMetros?: number;

  @ApiPropertyOptional({ example: 150, description: 'ROCKPORT: frecuencia cardíaca final (ppm)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(30)
  @Max(240)
  frecuenciaCardiacaFinal?: number;

  @ApiPropertyOptional({
    example: false,
    description: 'true = el profesor confirma que registra la prueba pese a la advertencia por restricción médica.',
  })
  @IsOptional()
  @IsBoolean()
  confirmarRiesgo?: boolean;
}
