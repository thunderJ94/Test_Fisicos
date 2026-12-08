import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../decorators/public.decorator.js';
import { PERMITIR_CAMBIO_PASSWORD_KEY } from '../../decorators/permitir-cambio-password.decorator.js';
import type { JwtPayload } from '../../interfaces/jwt-payload.interface.js';
import { Profesor } from '../../../profesores/entities/profesore.entity.js';

/**
 * Guard global (APP_GUARD): exige un JWT válido en todos los endpoints
 * salvo los marcados con @Public(). Además de la firma, verifica contra la BD que:
 *  - la cuenta siga existiendo y activa,
 *  - el rol del token coincida con el actual,
 *  - la versión de contraseña (`tv`) coincida (cambiar/restablecer la contraseña invalida los tokens anteriores),
 *  - si la cuenta debe cambiar su contraseña, solo pueda usar los endpoints marcados con @PermitirCambioPassword().
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
    @InjectRepository(Profesor)
    private readonly cuentas: Repository<Profesor>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const objetivos = [context.getHandler(), context.getClass()];
    const esPublico = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, objetivos);
    if (esPublico) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('No se proporcionó token de autenticación');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    const cuenta = await this.cuentas.findOne({
      where: { id: payload.sub },
      relations: { rol: true },
      select: {
        id: true,
        activo: true,
        tokenVersion: true,
        debeCambiarPassword: true,
        estudianteId: true,
        rol: { idRol: true, nombreRol: true },
      },
    });
    if (
      !cuenta ||
      cuenta.activo === false ||
      cuenta.rol?.nombreRol !== payload.rol ||
      (payload.tv ?? 0) !== cuenta.tokenVersion
    ) {
      throw new UnauthorizedException('Sesión no válida. Inicia sesión nuevamente.');
    }

    if (cuenta.debeCambiarPassword) {
      const permitido = this.reflector.getAllAndOverride<boolean>(PERMITIR_CAMBIO_PASSWORD_KEY, objetivos);
      if (!permitido) {
        throw new ForbiddenException({
          statusCode: 403,
          code: 'PASSWORD_CHANGE_REQUIRED',
          message: 'Debes cambiar tu contraseña temporal antes de continuar.',
        });
      }
    }

    (request as Request & { user?: JwtPayload }).user = {
      ...payload,
      estudianteId: cuenta.estudianteId ?? null,
      cpw: cuenta.debeCambiarPassword,
    };
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
