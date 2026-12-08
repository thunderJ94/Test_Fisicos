import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Curso } from './entities/curso.entity.js';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { CreateCursoDto } from './dto/create-curso.dto.js';
import { UpdateCursoDto } from './dto/update-curso.dto.js';
import { AccessService } from '../common/access/access.service.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@Injectable()
export class CursosService {
  constructor(
    @InjectRepository(Curso)
    private readonly cursoRepository: Repository<Curso>,
    @InjectRepository(Profesor)
    private readonly cuentaRepository: Repository<Profesor>,
    private readonly access: AccessService,
  ) {}

  /**
   * Solo un PROFESOR crea cursos y siempre quedan a su nombre: el propietario sale del
   * token (`user.sub`), nunca de `dto.profesorId` (campo aceptado por compatibilidad e ignorado).
   */
  async create(dto: CreateCursoDto, user: JwtPayload) {
    if (user.rol !== TipoRol.PROFESOR) {
      throw new ForbiddenException('Solo un PROFESOR puede crear cursos');
    }
    const curso = this.cursoRepository.create({ nombre: dto.nombre, gestion: dto.gestion, profesorId: user.sub });
    return this.cursoRepository.save(curso);
  }

  /** PROFESOR: sus cursos. ADMIN: todos (o los de `profesorId` si se indica). */
  async findAll(user: JwtPayload, profesorId?: number) {
    const filtro = this.access.esAdmin(user) ? profesorId : user.sub;
    return this.cargar(filtro);
  }

  /** Ruta histórica GET /cursos/profesor/:profesorId (la usa el frontend actual). */
  async findAllByProfesor(profesorId: number, user: JwtPayload) {
    if (!this.access.esAdmin(user) && profesorId !== user.sub) {
      throw new ForbiddenException('Solo puedes ver tus propios cursos');
    }
    return this.cargar(profesorId);
  }

  private async cargar(profesorId?: number) {
    const cursos = await this.cursoRepository.find({
      where: { activo: true, ...(profesorId !== undefined ? { profesorId } : {}) },
      relations: { estudiantes: true },
      order: { nombre: 'ASC' },
    });
    cursos.forEach((c) => (c.estudiantes = (c.estudiantes ?? []).filter((e) => e.activo)));
    return cursos;
  }

  async findOne(idCurso: number, user: JwtPayload) {
    const curso = await this.cursoRepository.findOne({
      where: { idCurso, activo: true },
      relations: { estudiantes: true },
    });
    if (!curso) throw new NotFoundException(`El curso con ID ${idCurso} no fue encontrado`);
    this.access.verificarCurso(curso, user);
    curso.estudiantes = (curso.estudiantes ?? []).filter((e) => e.activo);
    return curso;
  }

  async update(idCurso: number, dto: UpdateCursoDto, user: JwtPayload) {
    const curso = await this.access.assertCurso(idCurso, user);
    this.cursoRepository.merge(curso, dto);
    return this.cursoRepository.save(curso);
  }

  /** Baja lógica. */
  async remove(idCurso: number, user: JwtPayload) {
    const curso = await this.access.assertCurso(idCurso, user);
    curso.activo = false;
    return this.cursoRepository.save(curso);
  }
}
