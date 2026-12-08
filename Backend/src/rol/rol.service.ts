import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rol, TipoRol } from './entities/rol.entity.js';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  findAll() {
    return this.rolRepository.find({ order: { idRol: 'ASC' } });
  }

  async findByNombre(nombreRol: TipoRol): Promise<Rol> {
    const rol = await this.rolRepository.findOne({ where: { nombreRol } });
    if (!rol) {
      throw new Error(`El rol ${nombreRol} no existe en la base de datos`);
    }
    return rol;
  }

  /** Crea los roles que falten (idempotente). Se invoca desde AuthService.onModuleInit. */
  async sembrarRoles(): Promise<void> {
    for (const nombreRol of Object.values(TipoRol)) {
      const existe = await this.rolRepository.findOne({ where: { nombreRol } });
      if (!existe) {
        await this.rolRepository.save(this.rolRepository.create({ nombreRol }));
      }
    }
  }
}
