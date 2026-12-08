import { Module } from '@nestjs/common';
import { CalculosService } from './calculos.service.js';
import { CalculosController } from './calculos.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ParticipacionesTest, Estudiante])],
  controllers: [CalculosController],
  providers: [CalculosService],
  exports: [CalculosService]
})
export class CalculosModule {}
