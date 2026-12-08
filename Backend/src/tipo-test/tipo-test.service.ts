import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TipoTest } from './entities/tipo-test.entity.js';

const CATALOGO_BASE = [
  {
    nombre: 'Test de Rockport',
    descripcion: 'Caminata de 1 milla (1 609 m). Registra tiempo y frecuencia cardíaca final.',
    unidadesMedida: 'min · ppm',
  },
  {
    nombre: 'Test de Cooper',
    descripcion: 'Carrera de 12 minutos. Registra la distancia recorrida en metros.',
    unidadesMedida: 'm',
  },
];

@Injectable()
export class TipoTestService implements OnModuleInit {
  constructor(
    @InjectRepository(TipoTest)
    private readonly repo: Repository<TipoTest>,
  ) {}

  /** Siembra Rockport y Cooper si faltan (Rockport = id 1 y Cooper = id 2 en una BD nueva). */
  async onModuleInit() {
    for (const tipo of CATALOGO_BASE) {
      if (!(await this.repo.findOne({ where: { nombre: tipo.nombre } }))) {
        await this.repo.save(this.repo.create(tipo));
      }
    }
  }

  findAll() {
    return this.repo.find({ order: { idTipoTest: 'ASC' } });
  }

  async findOne(idTipoTest: number) {
    const tipo = await this.repo.findOne({ where: { idTipoTest } });
    if (!tipo) throw new NotFoundException(`El tipo de test con ID ${idTipoTest} no fue encontrado`);
    return tipo;
  }
}
