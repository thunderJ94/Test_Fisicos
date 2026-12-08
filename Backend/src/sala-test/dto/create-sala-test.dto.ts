import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateSalaTestDto {
  @ApiProperty({ example: 'Test de Cooper — 1er trimestre' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'El título es obligatorio' })
  @MaxLength(150)
  titulo: string;

  @ApiProperty({ example: 1, description: 'idCurso evaluado' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cursoId: number;

  @ApiProperty({ example: 2, description: 'idTipoTest (GET /api/tipo-test): 1 = Rockport, 2 = Cooper en una BD nueva' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tipoTestId: number;
}
