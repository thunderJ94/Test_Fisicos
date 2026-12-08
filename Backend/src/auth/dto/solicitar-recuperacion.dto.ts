import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Un profesor que olvidó su contraseña pide al administrador que la restablezca. */
export class SolicitarRecuperacionDto {
  @ApiProperty({ example: 'carlos.mendoza@colegio.edu', description: 'Usuario (correo) del profesor' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @IsNotEmpty({ message: 'Ingresa tu usuario (correo)' })
  @MaxLength(150)
  identificador: string;
}
