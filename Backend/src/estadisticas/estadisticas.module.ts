import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstadisticasService } from './estadisticas.service.js';
import { EstadisticasController } from './estadisticas.controller.js';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { Curso } from '../cursos/entities/curso.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { SalaTest } from '../sala-test/entities/sala-test.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ParticipacionesTest, Profesor, Curso, Estudiante, SalaTest])],
  controllers: [EstadisticasController],
  providers: [EstadisticasService],
})
export class EstadisticasModule {}
