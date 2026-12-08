import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InsigniaEstudiante } from './entities/insignia-estudiante.entity.js';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { CATALOGO_INSIGNIAS, UMBRAL_VO2_ACERO, type DefinicionInsignia } from './insignias.catalogo.js';
import { normalizarValoracion } from '../common/valoracion.js';

@Injectable()
export class InsigniasService {
  constructor(
    @InjectRepository(InsigniaEstudiante) private readonly repo: Repository<InsigniaEstudiante>,
    @InjectRepository(ParticipacionesTest) private readonly participaciones: Repository<ParticipacionesTest>,
  ) {}

  catalogo(): DefinicionInsignia[] {
    return CATALOGO_INSIGNIAS;
  }

  /** Insignias ganadas por un estudiante (con los datos del catálogo), más recientes primero. */
  async listarDeEstudiante(estudianteId: number) {
    const ganadas = await this.repo.find({ where: { estudianteId }, order: { fechaObtenida: 'DESC' } });
    return ganadas.flatMap((g) => {
      const def = CATALOGO_INSIGNIAS.find((c) => c.codigo === g.codigo);
      return def ? [{ ...def, fechaObtenida: g.fechaObtenida }] : [];
    });
  }

  /**
   * Evalúa las reglas tras guardar una participación y otorga las insignias nuevas.
   * Devuelve SOLO las recién ganadas (para avisar en pantalla).
   */
  async evaluar(participacion: ParticipacionesTest, estudiante: Estudiante): Promise<DefinicionInsignia[]> {
    const ya = new Set((await this.repo.find({ where: { estudianteId: estudiante.idEstudiante } })).map((i) => i.codigo));

    const historial = await this.participaciones.find({
      where: { estudianteId: estudiante.idEstudiante },
      order: { fechaRegistro: 'ASC', idParticipacion: 'ASC' },
    });
    const completadas = historial.filter((p) => p.completado);
    const vo2 = participacion.vo2MaxCalculado !== null ? Number(participacion.vo2MaxCalculado) : null;

    const previos = completadas
      .filter((p) => p.idParticipacion !== participacion.idParticipacion && p.vo2MaxCalculado !== null)
      .map((p) => Number(p.vo2MaxCalculado));
    const mejorPrevio = previos.length ? Math.max(...previos) : null;

    const umbral = estudiante.genero?.toUpperCase() === 'F' ? UMBRAL_VO2_ACERO.F : UMBRAL_VO2_ACERO.M;

    const reglas: Record<string, boolean> = {
      PRIMER_PASO: completadas.length >= 1,
      CONSTANCIA: completadas.length >= 3,
      RESISTENCIA_ACERO: vo2 !== null && vo2 >= umbral,
      ATLETA_EXCELENTE: normalizarValoracion(participacion.valoracion) === 'Excelente',
      SUPERACION: vo2 !== null && mejorPrevio !== null && vo2 >= mejorPrevio * 1.05,
    };

    const nuevas: DefinicionInsignia[] = [];
    for (const def of CATALOGO_INSIGNIAS) {
      if (reglas[def.codigo] && !ya.has(def.codigo)) {
        try {
          await this.repo.save(
            this.repo.create({
              estudianteId: estudiante.idEstudiante,
              codigo: def.codigo,
              participacionId: participacion.idParticipacion,
            }),
          );
          nuevas.push(def);
        } catch {
          /* carrera con otra petición: la restricción única ya la otorgó */
        }
      }
    }
    return nuevas;
  }
}
