import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateCursoDto {
  @ApiProperty({ example: '5to de Secundaria A', description: 'Nombre del curso/paralelo' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El nombre del curso es obligatorio' })
  @MaxLength(150)
  nombre: string;

  @ApiProperty({ example: '2026', description: 'Gestión académica' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'La gestión es obligatoria' })
  @MaxLength(50)
  gestion: string;

  @ApiPropertyOptional({
    example: 2,
    description: 'Obsoleto: se ignora. El dueño del curso es siempre el PROFESOR autenticado.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  profesorId?: number;
}
