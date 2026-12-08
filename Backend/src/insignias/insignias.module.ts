import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InsigniasService } from './insignias.service.js';
import { InsigniasController } from './insignias.controller.js';
import { InsigniaEstudiante } from './entities/insignia-estudiante.entity.js';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([InsigniaEstudiante, ParticipacionesTest])],
  controllers: [InsigniasController],
  providers: [InsigniasService],
  exports: [InsigniasService],
})
export class InsigniasModule {}
