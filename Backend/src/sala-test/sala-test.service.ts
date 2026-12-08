import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SalaTest } from './entities/sala-test.entity.js';
import { TipoTest } from '../tipo-test/entities/tipo-test.entity.js';
import { CreateSalaTestDto } from './dto/create-sala-test.dto.js';
import { UpdateSalaTestDto } from './dto/update-sala-test.dto.js';
import { AccessService } from '../common/access/access.service.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

@Injectable()
export class SalaTestService {
  constructor(
    @InjectRepository(SalaTest)
    private readonly salaRepository: Repository<SalaTest>,
    @InjectRepository(TipoTest)
    private readonly tipoRepository: Repository<TipoTest>,
    private readonly access: AccessService,
  ) {}

  async create(dto: CreateSalaTestDto, user: JwtPayload) {
    await this.access.assertCurso(dto.cursoId, user);
    if (!(await this.tipoRepository.findOne({ where: { idTipoTest: dto.tipoTestId } }))) {
      throw new NotFoundException(`El tipo de test con ID ${dto.tipoTestId} no existe`);
    }
    return this.salaRepository.save(this.salaRepository.create(dto));
  }

  /** Salas abiertas del curso (las cerradas se consideran eliminadas). */
  async findAllByCurso(cursoId: number, user: JwtPayload) {
    await this.access.assertCurso(cursoId, user);
    return this.salaRepository.find({
      where: { cursoId, activa: true },
      relations: { tipoTest: true, curso: true },
      order: { fechaCreacion: 'DESC' },
    });
  }

  async findOne(idSala: number, user: JwtPayload) {
    await this.access.assertSala(idSala, user);
    return this.salaRepository.findOneOrFail({
      where: { idSala },
      relations: { tipoTest: true, curso: true, participaciones: { estudiante: true } },
    });
  }

  async update(idSala: number, dto: UpdateSalaTestDto, user: JwtPayload) {
    const sala = await this.access.assertSala(idSala, user);
    this.salaRepository.merge(sala, dto);
    return this.salaRepository.save(sala);
  }

  /** "Elimina" la sala: deja de aparecer en listados y no admite más registros; los resultados se conservan. */
  async cerrarSala(idSala: number, user: JwtPayload) {
    const sala = await this.access.assertSala(idSala, user);
    sala.activa = false;
    return this.salaRepository.save(sala);
  }
}
