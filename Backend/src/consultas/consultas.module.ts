import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsultasController } from './consultas.controller.js';
import { ConsultasService } from './consultas.service.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { InsigniasModule } from '../insignias/insignias.module.js';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Estudiante, ParticipacionesTest]), InsigniasModule],
  controllers: [ConsultasController],
  providers: [ConsultasService],
})
export class ConsultasModule {}
