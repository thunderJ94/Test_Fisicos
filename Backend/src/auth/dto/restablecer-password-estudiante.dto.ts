import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** El profesor fija una nueva contraseña para un estudiante suyo que la olvidó. */
export class RestablecerPasswordEstudianteDto {
  @ApiProperty({ example: 'NuevaClave#2026', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;
}
