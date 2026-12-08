import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CursosService } from './cursos.service.js';
import { CursosController } from './cursos.controller.js';
import { Curso } from './entities/curso.entity.js';
import { Profesor } from '../profesores/entities/profesore.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Curso, Profesor])],
  controllers: [CursosController],
  providers: [CursosService],
  exports: [CursosService],
})
export class CursosModule {}
