import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParticipacionesTestController } from './participaciones-test.controller.js';
import { ParticipacionesService } from './participaciones-test.service.js';
import { ParticipacionesTest } from './entities/participaciones-test.entity.js';
import { CalculosModule } from '../calculos/calculos.module.js';
import { InsigniasModule } from '../insignias/insignias.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([ParticipacionesTest]), CalculosModule, InsigniasModule],
  controllers: [ParticipacionesTestController],
  providers: [ParticipacionesService],
  exports: [ParticipacionesService],
})
export class ParticipacionesTestModule {}
