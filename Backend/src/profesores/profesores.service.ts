import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Profesor } from './entities/profesore.entity.js';
import { CreateProfesoreDto } from './dto/create-profesores.dto.js';
import { UpdateProfesoreDto } from './dto/update-profesore.dto.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { RolService } from '../rol/rol.service.js';
import { generarPasswordTemporal } from '../auth/utils/password-temporal.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

/** Gestión (solo ADMIN) de las cuentas con rol PROFESOR. */
@Injectable()
export class ProfesoresService {
  constructor(
    @InjectRepository(Profesor)
    private readonly repo: Repository<Profesor>,
    private readonly rolService: RolService,
  ) {}

  /** Nunca expone passwordHash ni tokens de recuperación. */
  private publico(p: Profesor) {
    return {
      id: p.id,
      nombre: p.nombre,
      apellido: p.apellido,
      nombreCompleto: p.nombreCompleto,
      usuario: p.usuario,
      rol: p.rol?.nombreRol ?? null,
      activo: p.activo !== false,
      bloqueadoHasta: p.bloqueadoHasta,
      intentoFallidos: p.intentoFallidos,
      debeCambiarPassword: p.debeCambiarPassword === true,
      createdAt: p.createdAt,
    };
  }

  async findAll() {
    const lista = await this.repo.find({
      where: { rol: { nombreRol: TipoRol.PROFESOR } },
      relations: { rol: true },
      order: { nombreCompleto: 'ASC' },
    });
    return lista.map((p) => this.publico(p));
  }

  private async buscarProfesor(id: number): Promise<Profesor> {
    const cuenta = await this.repo.findOne({ where: { id }, relations: { rol: true } });
    if (!cuenta || cuenta.rol?.nombreRol !== TipoRol.PROFESOR) {
      throw new NotFoundException(`El profesor con ID ${id} no fue encontrado`);
    }
    return cuenta;
  }

  async findOne(id: number) {
    return this.publico(await this.buscarProfesor(id));
  }

  async create(dto: CreateProfesoreDto) {
    if (await this.repo.findOne({ where: { usuario: dto.usuario } })) {
      throw new BadRequestException('El nombre de usuario ya está registrado');
    }

    const rol = await this.rolService.findByNombre(TipoRol.PROFESOR);
    const passwordTemporal = generarPasswordTemporal({ email: dto.usuario });
    const passwordHash = await bcrypt.hash(passwordTemporal, 10);
    let guardado: Profesor;
    try {
      guardado = await this.repo.save(
        this.repo.create({
          nombre: null,
          apellido: null,
          nombreCompleto: dto.usuario,
          email: null,
          usuario: dto.usuario,
          passwordHash,
          rolId: rol.idRol,
          activo: true,
          debeCambiarPassword: true,
          tokenVersion: 0,
          intentoFallidos: 0,
          bloqueadoHasta: null,
        }),
      );
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new BadRequestException('El nombre de usuario ya está registrado');
      }
      throw error;
    }

    return {
      tipo: 'creacion' as const,
      profesor: { id: guardado.id, nombre: dto.usuario, usuario: dto.usuario },
      passwordTemporal,
      aviso: 'Entrega estas credenciales al profesor. Deberá cambiar su contraseña obligatoriamente durante su primer inicio de sesión.',
    };
  }

  async update(id: number, dto: UpdateProfesoreDto) {
    const cuenta = await this.buscarProfesor(id);

    if (dto.usuario !== undefined && dto.usuario !== cuenta.usuario) {
      const ocupada = await this.repo.findOne({ where: { usuario: dto.usuario } });
      if (ocupada && ocupada.id !== id) throw new BadRequestException('El nombre de usuario ya está en uso.');
      cuenta.usuario = dto.usuario;
    }
    if (dto.nombre !== undefined) cuenta.nombre = dto.nombre;
    if (dto.apellido !== undefined) cuenta.apellido = dto.apellido;
    if (dto.nombre !== undefined || dto.apellido !== undefined) {
      cuenta.nombreCompleto = `${cuenta.nombre ?? ''} ${cuenta.apellido ?? ''}`.trim();
    }
    if (dto.activo !== undefined) cuenta.activo = dto.activo;


    return this.publico(await this.repo.save(cuenta));
  }

  async desbloquear(id: number) {
    const cuenta = await this.buscarProfesor(id);
    cuenta.intentoFallidos = 0;
    cuenta.bloqueadoHasta = null;
    return this.publico(await this.repo.save(cuenta));
  }

  /** Baja lógica: la cuenta queda inactiva (conserva cursos y registros). */
  async remove(id: number, admin: JwtPayload) {
    if (id === admin.sub) throw new ForbiddenException('No puedes desactivar tu propia cuenta');
    const cuenta = await this.buscarProfesor(id);
    cuenta.activo = false;
    await this.repo.save(cuenta);
    return { message: 'Cuenta de profesor desactivada' };
  }
}
