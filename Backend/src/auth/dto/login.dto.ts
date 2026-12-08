import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'carlos.mendoza@colegio.edu',
    description: 'Correo (ADMIN/PROFESOR) o nombre de usuario (ESTUDIANTE)',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty({ message: 'Ingresa tu nombre de usuario' })
  @MaxLength(150)
  identificador: string;

  @ApiProperty({ example: 'Cancha#2026Fuerte' })
  @IsString()
  @IsNotEmpty({ message: 'Ingresa tu contraseña' })
  @MaxLength(72)
  password: string;

  @ApiProperty({ description: 'Token generado por el widget de Cloudflare Turnstile en el navegador' })
  @IsString()
  @IsNotEmpty({ message: 'Completa la verificación de seguridad' })
  @MaxLength(2048)
  turnstileToken: string;
}
