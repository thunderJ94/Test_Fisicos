import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateEstudianteDto {
  @ApiProperty({ example: 1, description: 'idCurso al que pertenece el estudiante' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cursoId: number;

  @ApiProperty({ example: 'Lucía' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100)
  nombre: string;

  @ApiProperty({ example: 'Fernández Mamani' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Los apellidos son obligatorios' })
  @MaxLength(100)
  apellidos: string;

  @ApiProperty({ example: '2010-05-14', description: 'Formato YYYY-MM-DD' })
  @IsDateString({ strict: true }, { message: 'La fecha de nacimiento debe tener formato YYYY-MM-DD' })
  fechaNacimiento: string;

  @ApiProperty({ example: 'F', enum: ['M', 'F'] })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsIn(['M', 'F'], { message: 'El género debe ser M o F' })
  genero: string;

  @ApiProperty({ example: 48.5, description: 'Peso en kilogramos' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(10)
  @Max(250)
  pesoKg: number;

  @ApiProperty({ example: 156, description: 'Estatura en centímetros' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(80)
  @Max(250)
  estatura: number;

  @ApiPropertyOptional({ example: 'Asma leve controlada con inhalador', description: 'Ficha médica: observaciones generales' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  observacionesMedicas?: string;

  @ApiPropertyOptional({ example: 'Alergia al polen y a la penicilina' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  alergias?: string;

  @ApiPropertyOptional({
    example: 'Lesión de rodilla',
    description: 'Restricciones físicas. Una restricción impide/advierte al registrar pruebas de alta intensidad (Cooper).',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  restriccionesFisicas?: string;
}
