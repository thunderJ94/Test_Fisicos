import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Estudiante } from './entities/estudiante.entity.js';
import { CreateEstudianteDto } from './dto/create-estudiante.dto.js';
import { UpdateEstudianteDto } from './dto/update-estudiante.dto.js';
import { AccessService } from '../common/access/access.service.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

@Injectable()
export class EstudiantesService {
  constructor(
    @InjectRepository(Estudiante)
    private readonly estudianteRepository: Repository<Estudiante>,
    private readonly access: AccessService,
  ) {}

  async create(dto: CreateEstudianteDto, user: JwtPayload) {
    await this.access.assertCurso(dto.cursoId, user);
    return this.estudianteRepository.save(this.estudianteRepository.create(dto));
  }

  async findAllByCurso(cursoId: number, user: JwtPayload) {
    await this.access.assertCurso(cursoId, user);
    return this.estudianteRepository.find({
      where: { cursoId, activo: true },
      order: { apellidos: 'ASC', nombre: 'ASC' },
    });
  }

  findOne(idEstudiante: number, user: JwtPayload) {
    return this.access.assertEstudiante(idEstudiante, user);
  }

  async update(idEstudiante: number, dto: UpdateEstudianteDto, user: JwtPayload) {
    const estudiante = await this.access.assertEstudiante(idEstudiante, user);
    this.estudianteRepository.merge(estudiante, dto);
    return this.estudianteRepository.save(estudiante);
  }

  /** Baja lógica: conserva sus resultados históricos. */
  async remove(idEstudiante: number, user: JwtPayload) {
    const estudiante = await this.access.assertEstudiante(idEstudiante, user);
    estudiante.activo = false;
    await this.estudianteRepository.save(estudiante);
    return { message: 'Estudiante eliminado' };
  }
}
