import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ParticipacionesTest } from './entities/participaciones-test.entity.js';
import { SalaTest } from '../sala-test/entities/sala-test.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { CalculosService } from '../calculos/calculos.service.js';
import { AccessService } from '../common/access/access.service.js';
import { InsigniasService } from '../insignias/insignias.service.js';
import { evaluarRestriccion } from '../common/restricciones.js';
import { CreateParticipacionesTestDto, TipoPrueba } from './dto/create-participaciones-test.dto.js';
import { UpdateParticipacionesTestDto } from './dto/update-participaciones-test.dto.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

interface Mediciones {
  tiempoSegundos?: number | null;
  distanciaMetros?: number | null;
  frecuenciaCardiacaFinal?: number | null;
}

@Injectable()
export class ParticipacionesService {
  constructor(
    @InjectRepository(ParticipacionesTest)
    private readonly participacionRepository: Repository<ParticipacionesTest>,
    private readonly calculosService: CalculosService,
    private readonly access: AccessService,
    private readonly insignias: InsigniasService,
  ) {}

  /** Deduce el tipo de prueba por el nombre del tipo de test de la sala. */
  private tipoDeSala(sala: SalaTest): TipoPrueba | null {
    const nombre = (sala.tipoTest?.nombre ?? '').toLowerCase();
    if (nombre.includes('cooper')) return TipoPrueba.COOPER;
    if (nombre.includes('rockport')) return TipoPrueba.ROCKPORT;
    return null;
  }

  /** Valida las mediciones requeridas por la prueba y calcula VO2 máx + valoración. */
  private calcular(tipo: TipoPrueba, est: Estudiante, m: Mediciones) {
    if (tipo === TipoPrueba.ROCKPORT) {
      if (!m.tiempoSegundos || !m.frecuenciaCardiacaFinal) {
        throw new BadRequestException('El test de Rockport requiere tiempoSegundos y frecuenciaCardiacaFinal');
      }
      const r = this.calculosService.calcularRockport(
        Number(est.pesoKg),
        est.genero,
        new Date(est.fechaNacimiento),
        m.tiempoSegundos / 60,
        m.frecuenciaCardiacaFinal,
      );
      return { vo2MaxCalculado: r.vo2Max, valoracion: r.valoracion };
    }
    if (!m.distanciaMetros) {
      throw new BadRequestException('El test de Cooper requiere distanciaMetros');
    }
    const r = this.calculosService.calcularCooper(m.distanciaMetros, est.genero);
    return { vo2MaxCalculado: r.vo2Max, valoracion: r.valoracion };
  }

  /**
   * Registra el resultado de un estudiante en una sala. Si ya tenía uno en esa sala
   * lo reemplaza (una participación por estudiante y sala).
   */
  async registrarPrueba(dto: CreateParticipacionesTestDto, user: JwtPayload) {
    const sala = await this.access.assertSala(dto.salaId, user);
    if (!sala.activa) throw new BadRequestException('La sala está cerrada: no admite nuevos registros');

    const tipoSala = this.tipoDeSala(sala);
    if (tipoSala && tipoSala !== dto.tipoPrueba) {
      throw new BadRequestException(`La sala es de tipo ${tipoSala}: tipoPrueba no coincide (${dto.tipoPrueba})`);
    }

    const estudiante = await this.access.assertEstudiante(dto.estudianteId, user);
    if (estudiante.cursoId !== sala.cursoId) {
      throw new BadRequestException('El estudiante no pertenece al curso de esta sala');
    }

    const restriccion = evaluarRestriccion(estudiante.restriccionesFisicas, estudiante.observacionesMedicas, dto.tipoPrueba);
    if (restriccion.nivel === 'BLOQUEO') {
      throw new ForbiddenException({
        message: restriccion.motivo,
        codigo: 'RESTRICCION_MEDICA_BLOQUEO',
        statusCode: 403,
      });
    }
    if (restriccion.nivel === 'ADVERTENCIA' && !dto.confirmarRiesgo) {
      throw new ConflictException({
        message: restriccion.motivo,
        codigo: 'RESTRICCION_MEDICA_ADVERTENCIA',
        statusCode: 409,
      });
    }

    const calculo = this.calcular(dto.tipoPrueba, estudiante, dto);

    const existente = await this.participacionRepository.findOne({
      where: { salaId: dto.salaId, estudianteId: dto.estudianteId },
    });
    const participacion = existente ?? this.participacionRepository.create({
      salaId: dto.salaId,
      estudianteId: dto.estudianteId,
    });

    participacion.tiempoSegundos = dto.tiempoSegundos ?? null;
    participacion.distanciaMetros = dto.distanciaMetros ?? null;
    participacion.frecuenciaCardiacaFinal = dto.frecuenciaCardiacaFinal ?? null;
    participacion.vo2MaxCalculado = calculo.vo2MaxCalculado;
    participacion.valoracion = calculo.valoracion;
    participacion.completado = true;

    const guardada = await this.participacionRepository.save(participacion);
    const insigniasNuevas = await this.insignias.evaluar(guardada, estudiante);
    return { ...guardada, insigniasNuevas };
  }

  async obtenerPorSala(salaId: number, user: JwtPayload) {
    await this.access.assertSala(salaId, user);
    return this.participacionRepository.find({
      where: { salaId },
      relations: { estudiante: true },
      order: { idParticipacion: 'ASC' },
    });
  }

  private async cargar(idParticipacion: number, user: JwtPayload) {
    const p = await this.participacionRepository.findOne({
      where: { idParticipacion },
      relations: { estudiante: true, sala: { tipoTest: true, curso: true } },
    });
    if (!p) throw new NotFoundException(`La participación con ID ${idParticipacion} no fue encontrada`);
    this.access.verificarCurso(p.sala.curso, user);
    return p;
  }

  findOne(idParticipacion: number, user: JwtPayload) {
    return this.cargar(idParticipacion, user);
  }

  async update(idParticipacion: number, dto: UpdateParticipacionesTestDto, user: JwtPayload) {
    const p = await this.cargar(idParticipacion, user);
    const tipo = this.tipoDeSala(p.sala);
    if (!tipo) throw new BadRequestException('No se pudo deducir el tipo de prueba de la sala');

    const mediciones: Mediciones = {
      tiempoSegundos: dto.tiempoSegundos ?? p.tiempoSegundos,
      distanciaMetros: dto.distanciaMetros ?? p.distanciaMetros,
      frecuenciaCardiacaFinal: dto.frecuenciaCardiacaFinal ?? p.frecuenciaCardiacaFinal,
    };
    const calculo = this.calcular(tipo, p.estudiante, mediciones);

    p.tiempoSegundos = mediciones.tiempoSegundos ?? null;
    p.distanciaMetros = mediciones.distanciaMetros ?? null;
    p.frecuenciaCardiacaFinal = mediciones.frecuenciaCardiacaFinal ?? null;
    p.vo2MaxCalculado = calculo.vo2MaxCalculado;
    p.valoracion = calculo.valoracion;
    const guardada = await this.participacionRepository.save(p);
    const insigniasNuevas = await this.insignias.evaluar(guardada, p.estudiante);
    return { ...guardada, insigniasNuevas };
  }

  async remove(idParticipacion: number, user: JwtPayload) {
    const p = await this.cargar(idParticipacion, user);
    await this.participacionRepository.remove(p);
    return { message: 'Participación eliminada' };
  }
}
