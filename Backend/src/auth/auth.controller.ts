import { Body, Controller, Get, Header, HttpCode, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { Roles } from './decorators/roles.decorator.js';
import { PermitirCambioPassword } from './decorators/permitir-cambio-password.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';
import { LoginDto } from './dto/login.dto.js';
import { CrearCuentaEstudianteDto } from './dto/crear-cuenta-estudiante.dto.js';
import { LogsQueryDto } from './dto/logs-query.dto.js';
import { RestablecerPasswordEstudianteDto } from './dto/restablecer-password-estudiante.dto.js';
import { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import {
  LoginResponseDto,
  RegisterResponseDto,
  UsuarioSesionDto,
} from './dto/auth-responses.dto.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { obtenerOrigen } from '../common/http/client-origin.js';
import { RateLimit } from './rate-limit/rate-limit.decorator.js';

const TODOS = [TipoRol.ADMIN, TipoRol.PROFESOR, TipoRol.ESTUDIANTE] as const;

const origen = obtenerOrigen;
const MIN_15 = 15 * 60_000;

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @RateLimit({ cubo: 'login', max: 100, ventanaMs: MIN_15 })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Inicia sesión con nombre de usuario (todos los roles) y devuelve el JWT (incluye el rol)',
    description: 'Exige `turnstileToken` (Cloudflare Turnstile), que se verifica en el servidor antes de consultar las credenciales. El evento INGRESO se guarda en PostgreSQL ANTES de entregar el JWT: si ese registro falla responde 503 y no se entrega ningún token. Si la cuenta tiene una contraseña temporal, `usuario.debeCambiarPassword` es true y solo podrá usar /auth/cambiar-password hasta cambiarla.',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    const { ip, browser } = origen(req);
    return this.authService.login(dto, ip, browser);
  }

  @Roles(...TODOS)
  @PermitirCambioPassword()
  @RateLimit({ cubo: 'cambiar-password', max: 15, ventanaMs: MIN_15 })
  @ApiBearerAuth()
  @Post('cambiar-password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Cambia la contraseña de la cuenta autenticada (obligatorio tras un restablecimiento del administrador)',
    description: 'Devuelve un token nuevo; los anteriores dejan de ser válidos.',
  })
  cambiarPassword(@Body() dto: CambiarPasswordDto, @CurrentUser() user: JwtPayload, @Req() req: Request) {
    const { ip, browser } = origen(req);
    return this.authService.cambiarPassword(dto, user, ip, browser);
  }

  @Roles(...TODOS)
  @PermitirCambioPassword()
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Registra la salida (evento SALIDA) en logs_acceso',
    description: 'Responde 200 con `salidaRegistrada: true` solo si el evento quedó guardado; si falla el guardado responde 503.',
  })
  logout(@CurrentUser() user: JwtPayload, @Req() req: Request) {
    const { ip, browser } = origen(req);
    return this.authService.logout(user, ip, browser);
  }

  @Roles(...TODOS)
  @PermitirCambioPassword()
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Datos de la cuenta autenticada' })
  @ApiOkResponse({ type: UsuarioSesionDto })
  me(@CurrentUser() user: JwtPayload) {
    return this.authService.me(user);
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @ApiBearerAuth()
  @Post('cuenta-estudiante')
  @ApiOperation({
    summary: 'Crea el usuario y la contraseña (rol ESTUDIANTE) de un estudiante de tu curso',
    description:
      'Sin correo. Un estudiante solo puede tener un usuario. El profesor solo puede hacerlo con estudiantes de sus propios cursos; el ADMIN con cualquiera.',
  })
  @ApiCreatedResponse({ type: RegisterResponseDto })
  crearCuentaEstudiante(@Body() dto: CrearCuentaEstudianteDto, @CurrentUser() user: JwtPayload, @Req() req: Request) {
    const { ip, browser } = origen(req);
    return this.authService.crearCuentaEstudiante(dto, user, ip, browser);
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @ApiBearerAuth()
  @Get('cuenta-estudiante/:estudianteId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Indica si el estudiante ya tiene usuario y cuál es (nunca devuelve contraseñas)' })
  estadoCuentaEstudiante(@Param('estudianteId', ParseIntPipe) estudianteId: number, @CurrentUser() user: JwtPayload) {
    return this.authService.estadoCuentaEstudiante(estudianteId, user);
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @ApiBearerAuth()
  @Patch('cuenta-estudiante/:estudianteId/password')
  @ApiOperation({
    summary: 'Restablece la contraseña de un estudiante de tu curso',
    description: 'La contraseña anterior y las sesiones abiertas del estudiante dejan de funcionar.',
  })
  restablecerPasswordEstudiante(
    @Param('estudianteId', ParseIntPipe) estudianteId: number,
    @Body() dto: RestablecerPasswordEstudianteDto,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    const { ip, browser } = origen(req);
    return this.authService.restablecerPasswordEstudiante(estudianteId, dto, user, ip, browser);
  }

  @Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
  @ApiBearerAuth()
  @Get('cuentas-estudiantes/curso/:cursoId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Usuarios creados para los estudiantes de un curso (para mostrar su estado en la tabla)' })
  cuentasDeCurso(@Param('cursoId', ParseIntPipe) cursoId: number, @CurrentUser() user: JwtPayload) {
    return this.authService.cuentasDeCurso(cursoId, user);
  }

  @Roles(TipoRol.ADMIN)
  @RateLimit({ cubo: 'admin-logs', max: 120, ventanaMs: 60_000 })
  @ApiBearerAuth()
  @Get('logs-acceso')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Historial de auditoría paginado (ingresos, salidas, intentos fallidos, bloqueos) — solo ADMIN' })
  logs(@Query() query: LogsQueryDto) {
    return this.authService.listarLogs(query);
  }
}
