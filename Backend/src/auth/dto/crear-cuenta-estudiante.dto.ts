import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsString, Matches, MaxLength, MinLength, Min } from 'class-validator';

export const USUARIO_REGEX = /^[a-z0-9][a-z0-9._-]{3,29}$/;

/** Un profesor (o ADMIN) crea el usuario y la contraseña de un estudiante de su curso. Sin correo. */
export class CrearCuentaEstudianteDto {
  @ApiProperty({ example: 1, description: 'idEstudiante al que se vincula la cuenta' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  estudianteId: number;

  @ApiProperty({ example: 'lucia.fernandez', description: '4-30 caracteres: letras minúsculas, números, punto, guion y guion bajo' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @Matches(USUARIO_REGEX, {
    message: 'El usuario debe tener 4-30 caracteres (letras minúsculas, números, punto, guion o guion bajo) y no puede contener "@".',
  })
  usuario: string;

  @ApiProperty({ example: 'Estudiante#2026', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password: string;
}
