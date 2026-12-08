import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** Cambio de contraseña de la propia cuenta (obligatorio tras un restablecimiento del ADMIN). */
export class CambiarPasswordDto {
  @ApiProperty({ description: 'Contraseña actual (o la temporal entregada por el administrador)' })
  @IsString()
  @IsNotEmpty({ message: 'Ingresa tu contraseña actual' })
  @MaxLength(72)
  passwordActual: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  passwordNueva: string;

  @ApiProperty({ description: 'Debe coincidir con passwordNueva' })
  @IsString()
  @IsNotEmpty({ message: 'Confirma la nueva contraseña' })
  @MaxLength(72)
  confirmacion: string;
}
