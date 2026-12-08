import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoRol } from '../../rol/entities/rol.entity.js';

/** Solo documentación (Scalar/Swagger): forma de las respuestas de /auth. */
export class UsuarioSesionDto {
  @ApiProperty({ example: 3 }) id: number;
  @ApiProperty({ example: 'Carlos Mendoza Rojas' }) nombre: string;
  @ApiPropertyOptional({ example: 'Mendoza Rojas', type: String, nullable: true }) apellido?: string | null;
  @ApiProperty({ example: 'carlos.mendoza@colegio.edu', description: 'Correo (ADMIN/PROFESOR) o usuario (ESTUDIANTE)' }) email: string;
  @ApiPropertyOptional({ example: 'lucia.fernandez', type: String, nullable: true, description: 'Solo ESTUDIANTE' }) usuario?: string | null;
  @ApiProperty({ example: false, description: 'true = debe cambiar su contraseña antes de continuar' }) debeCambiarPassword: boolean;
  @ApiProperty({ enum: TipoRol, example: TipoRol.PROFESOR }) rol: TipoRol;
  @ApiPropertyOptional({ example: null, type: Number, nullable: true, description: 'Solo ESTUDIANTE' }) estudianteId?: number | null;
}

export class LoginResponseDto {
  @ApiProperty({ example: 'Inicio de sesion exitoso' }) message: string;
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }) access_token: string;
  @ApiProperty({ type: UsuarioSesionDto }) usuario: UsuarioSesionDto;
  @ApiProperty({ type: UsuarioSesionDto, description: 'Alias de `usuario` (compatibilidad con el frontend)' })
  profesor: UsuarioSesionDto;
}

export class RegisterResponseDto {
  @ApiProperty({ example: 'Cuenta creada exitosamente' }) message: string;
  @ApiProperty({ type: UsuarioSesionDto }) usuario: UsuarioSesionDto;
}
