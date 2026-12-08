import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfesoresService } from './profesores.service.js';
import { ProfesoresController } from './profesores.controller.js';
import { Profesor } from './entities/profesore.entity.js';
import { RolModule } from '../rol/rol.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Profesor]), RolModule],
  controllers: [ProfesoresController],
  providers: [ProfesoresService],
  exports: [ProfesoresService],
})
export class ProfesoresModule {}
