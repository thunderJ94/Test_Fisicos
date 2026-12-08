import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Curso } from '../../cursos/entities/curso.entity.js';
import { Estudiante } from '../../estudiantes/entities/estudiante.entity.js';
import { SalaTest } from '../../sala-test/entities/sala-test.entity.js';
import { TipoRol } from '../../rol/entities/rol.entity.js';
import type { JwtPayload } from '../../auth/interfaces/jwt-payload.interface.js';

/**
 * Control de acceso a nivel de DATOS (el RolesGuard controla el nivel de endpoint):
 *  - ADMIN accede a todo.
 *  - PROFESOR solo a sus cursos y a lo que cuelga de ellos (estudiantes, salas, participaciones).
 */
@Injectable()
export class AccessService {
  constructor(
    @InjectRepository(Curso) private readonly cursos: Repository<Curso>,
    @InjectRepository(Estudiante) private readonly estudiantes: Repository<Estudiante>,
    @InjectRepository(SalaTest) private readonly salas: Repository<SalaTest>,
  ) {}

  esAdmin(user: JwtPayload): boolean {
    return user.rol === TipoRol.ADMIN;
  }

  /** Lanza 403 si el usuario no es ADMIN ni el profesor dueño del curso. */
  verificarCurso(curso: Pick<Curso, 'profesorId'>, user: JwtPayload): void {
    if (this.esAdmin(user)) return;
    if (user.rol === TipoRol.PROFESOR && curso.profesorId === user.sub) return;
    throw new ForbiddenException('No tienes acceso a este curso');
  }

  async assertCurso(idCurso: number, user: JwtPayload): Promise<Curso> {
    const curso = await this.cursos.findOne({ where: { idCurso, activo: true } });
    if (!curso) throw new NotFoundException(`El curso con ID ${idCurso} no fue encontrado`);
    this.verificarCurso(curso, user);
    return curso;
  }

  /** Devuelve el estudiante (con su curso) si el usuario puede gestionarlo. */
  async assertEstudiante(idEstudiante: number, user: JwtPayload): Promise<Estudiante> {
    const estudiante = await this.estudiantes.findOne({
      where: { idEstudiante, activo: true },
      relations: { curso: true },
    });
    if (!estudiante) {
      throw new NotFoundException(`El estudiante con ID ${idEstudiante} no fue encontrado`);
    }
    this.verificarCurso(estudiante.curso, user);
    return estudiante;
  }

  /** Devuelve la sala (con curso y tipo de test), abierta o cerrada, si el usuario puede gestionarla. */
  async assertSala(idSala: number, user: JwtPayload): Promise<SalaTest> {
    const sala = await this.salas.findOne({
      where: { idSala },
      relations: { curso: true, tipoTest: true },
    });
    if (!sala) throw new NotFoundException(`La sala de test con ID ${idSala} no fue encontrada`);
    this.verificarCurso(sala.curso, user);
    return sala;
  }
}
