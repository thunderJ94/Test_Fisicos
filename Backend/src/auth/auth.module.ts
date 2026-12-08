import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { LogAcceso } from './entities/log-acceso.entity.js';
import { SolicitudRecuperacion } from './entities/solicitud-recuperacion.entity.js';
import { RecuperacionService } from './recuperacion.service.js';
import { RecuperacionController } from './recuperacion.controller.js';
import { RateLimitService } from './rate-limit/rate-limit.service.js';
import { RolModule } from '../rol/rol.module.js';
import { JwtAuthGuard } from './guards/jwt-auth/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles/roles.guard.js';
import { TurnstileService } from './turnstile/turnstile.service.js';
import { AuditoriaService } from './auditoria.service.js';
import { RateLimitGuard } from './rate-limit/rate-limit.guard.js';

/**
 * Global: expone JwtService a toda la app y registra los guards GLOBALES:
 * 1) JwtAuthGuard → exige token salvo en @Public()
 * 2) RolesGuard   → exige @Roles(...) en cada endpoint (deniega por defecto)
 */
@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([Profesor, LogAcceso, SolicitudRecuperacion]),
    ConfigModule,
    RolModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256' as const,
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') || '1h') as any,
        },
        verifyOptions: { algorithms: ['HS256' as const] },
      }),
    }),
  ],
  controllers: [AuthController, RecuperacionController],
  providers: [
    AuthService,
    RecuperacionService,
    RateLimitService,
    TurnstileService,
    AuditoriaService,
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, JwtModule, AuditoriaService],
})
export class AuthModule {}
