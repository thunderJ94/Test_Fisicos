import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, Matches } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProfesoreDto {
  @ApiPropertyOptional({ example: 'Marcela' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional({ example: 'Quispe Vargas' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  apellido?: string;


  @ApiPropertyOptional({ example: 'marcela.quispe' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  usuario?: string;
  @ApiPropertyOptional({ example: true, description: 'false desactiva la cuenta (no podrá iniciar sesión)' })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

}
