import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Matches, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** El ADMIN crea la cuenta de un profesor únicamente con su nombre de usuario. */
export class CreateProfesoreDto {
  @ApiProperty({ example: 'marcela.quispe', description: 'Nombre de usuario único para iniciar sesión' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty({ message: 'El nombre de usuario es obligatorio' })
  @MaxLength(30)
  @Matches(/^[a-z0-9._-]{3,30}$/, { message: 'Usa entre 3 y 30 caracteres: letras minúsculas, números, punto, guion o guion bajo' })
  usuario: string;
}
