import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emailNormalizado = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]*$/;

export class RegisterDto {
  @ApiProperty({ example: 'Carlos', description: 'Nombre(s) del usuario' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100)
  @Matches(SOLO_LETRAS, { message: 'El nombre solo puede contener letras' })
  nombre: string;

  @ApiProperty({ example: 'Mendoza Rojas', description: 'Apellido(s) del usuario' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El apellido es obligatorio' })
  @MaxLength(100)
  @Matches(SOLO_LETRAS, { message: 'El apellido solo puede contener letras' })
  apellido: string;

  @ApiProperty({ example: 'carlos.mendoza@colegio.edu', description: 'Correo único de la cuenta' })
  @Transform(emailNormalizado)
  @IsEmail({}, { message: 'Ingresa un correo válido' })
  @MaxLength(150)
  email: string;

  @ApiProperty({
    example: 'Cancha#2026Fuerte',
    description:
      'Mínimo 8 caracteres con mayúscula, minúscula y número. Nivel mínimo INTERMEDIO (ver política en el README).',
    minLength: 8,
    maxLength: 72,
  })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contraseña no puede superar 72 caracteres (límite de bcrypt)' })
  password: string;
}
