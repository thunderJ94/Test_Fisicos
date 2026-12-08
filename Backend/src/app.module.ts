import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfesoresModule } from './profesores/profesores.module.js';
import { RolModule } from './rol/rol.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CursosModule } from './cursos/cursos.module.js';
import { EstudiantesModule } from './estudiantes/estudiantes.module.js';
import { TipoTestModule } from './tipo-test/tipo-test.module.js';
import { SalaTestModule } from './sala-test/sala-test.module.js';
import { ParticipacionesTestModule } from './participaciones-test/participaciones-test.module.js';
import { CalculosModule } from './calculos/calculos.module.js';
import { EstadisticasModule } from './estadisticas/estadisticas.module.js';
import { InsigniasModule } from './insignias/insignias.module.js';
import { ConsultasModule } from './consultas/consultas.module.js';
import { CommonModule } from './common/common.module.js';
import { HealthModule } from './health/health.module.js';
import { validateEnv } from './config/env.validation.js';
import { construirOpcionesBd } from './config/database.config.js';
import { MIGRACIONES } from './database/migrations/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ...construirOpcionesBd({
          NODE_ENV: configService.get<string>('NODE_ENV'),
          DATABASE_URL: configService.get<string>('DATABASE_URL'),
          DB_HOST: configService.get<string>('DB_HOST'),
          DB_PORT: configService.get<string>('DB_PORT'),
          DB_USER: configService.get<string>('DB_USER'),
          DB_PASSWORD: configService.get<string>('DB_PASSWORD'),
          DB_NAME: configService.get<string>('DB_NAME'),
          DB_SSL: configService.get<string>('DB_SSL'),
          DB_SSL_CA: configService.get<string>('DB_SSL_CA'),
          DB_POOL_MAX: configService.get<string>('DB_POOL_MAX'),
        }),
        autoLoadEntities: true,
        synchronize: false,
        migrations: MIGRACIONES,
        migrationsRun: configService.get<string>('RUN_MIGRATIONS') === 'true',
      }),
    }),
    CommonModule,
    ProfesoresModule,
    RolModule,
    AuthModule,
    CursosModule,
    EstudiantesModule,
    TipoTestModule,
    SalaTestModule,
    ParticipacionesTestModule,
    CalculosModule,
    EstadisticasModule,
    ConsultasModule,
    InsigniasModule,
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}