import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';
import { Profesor } from '../profesores/entities/profesore.entity.js';
import { Curso } from '../cursos/entities/curso.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { SalaTest } from '../sala-test/entities/sala-test.entity.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { AccessService } from '../common/access/access.service.js';
import { PdfService } from '../common/pdf/pdf.service.js';
import { normalizarValoracion } from '../common/valoracion.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

const fmtTiempo = (s?: number | null) =>
  s === null || s === undefined ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

@Injectable()
export class EstadisticasService {
  constructor(
    @InjectRepository(ParticipacionesTest)
    private readonly participacionRepository: Repository<ParticipacionesTest>,
    @InjectRepository(Profesor) private readonly cuentas: Repository<Profesor>,
    @InjectRepository(Curso) private readonly cursos: Repository<Curso>,
    @InjectRepository(Estudiante) private readonly estudiantes: Repository<Estudiante>,
    @InjectRepository(SalaTest) private readonly salas: Repository<SalaTest>,
    private readonly access: AccessService,
    private readonly pdf: PdfService,
  ) {}

  /** Resumen de una sala (PROFESOR: solo de sus cursos · ADMIN: cualquiera). */
  async obtenerResumenSala(salaId: number, user: JwtPayload) {
    await this.access.assertSala(salaId, user);

    const detalles = await this.participacionRepository.find({
      where: { salaId },
      relations: { estudiante: true },
      order: { idParticipacion: 'ASC' },
    });

    const conVo2 = detalles.filter((p) => p.vo2MaxCalculado !== null);
    const suma = conVo2.reduce((acc, p) => acc + Number(p.vo2MaxCalculado), 0);
    const distribucionValoracion: Record<string, number> = {};
    detalles.forEach((p) => {
      if (p.valoracion) distribucionValoracion[p.valoracion] = (distribucionValoracion[p.valoracion] ?? 0) + 1;
    });

    return {
      totalEvaluados: conVo2.length,
      promedioVo2Max: conVo2.length ? parseFloat((suma / conVo2.length).toFixed(2)) : 0,
      distribucionValoracion,
      detalles,
    };
  }

  /**
   * Estadísticas globales del rendimiento escolar (solo ADMIN).
   * Todo se calcula únicamente sobre CURSOS ACTIVOS (`cursos.activo = true`): cuando un profesor elimina
   * un curso (baja lógica) deja de aparecer en la gráfica y de contarse en los totales. Las participaciones,
   * salas y estudiantes del curso NO se borran: el historial se conserva en la BD.
   */
  async obtenerGenerales() {
    const [profesores, cursos, estudiantes, salas, evaluaciones] = await Promise.all([
      this.cuentas.count({ where: { rol: { nombreRol: TipoRol.PROFESOR } } }),
      this.cursos.count({ where: { activo: true } }),
      this.estudiantes
        .createQueryBuilder('e')
        .innerJoin('e.curso', 'c')
        .where('e.activo = :activo', { activo: true })
        .andWhere('c.activo = :activo', { activo: true })
        .getCount(),
      this.salas
        .createQueryBuilder('s')
        .innerJoin('s.curso', 'c')
        .where('c.activo = :activo', { activo: true })
        .getCount(),
      this.participacionesDeCursosActivos().getCount(),
    ]);

    const global = await this.participacionesDeCursosActivos()
      .select('AVG(p.vo2MaxCalculado)', 'promedio')
      .getRawOne<{ promedio: string | null }>();

    const valoraciones = await this.participacionesDeCursosActivos()
      .select('p.valoracion', 'valoracion')
      .addSelect('COUNT(p.idParticipacion)', 'total')
      .andWhere('p.valoracion IS NOT NULL')
      .groupBy('p.valoracion')
      .getRawMany<{ valoracion: string; total: string }>();

    const distribucionValoracion: Record<string, number> = {};
    valoraciones.forEach((v) => {
      const clave = normalizarValoracion(v.valoracion) ?? v.valoracion;
      distribucionValoracion[clave] = (distribucionValoracion[clave] ?? 0) + Number(v.total);
    });

    const porCurso = await this.participacionesDeCursosActivos()
      .innerJoin('c.profesor', 'pr')
      .select('c.idCurso', 'cursoId')
      .addSelect('c.nombre', 'curso')
      .addSelect('pr.nombreCompleto', 'profesor')
      .addSelect('COUNT(p.idParticipacion)', 'evaluaciones')
      .addSelect('AVG(p.vo2MaxCalculado)', 'promedioVo2Max')
      .groupBy('c.idCurso')
      .addGroupBy('c.nombre')
      .addGroupBy('pr.nombreCompleto')
      .orderBy('c.nombre', 'ASC')
      .getRawMany<{ cursoId: number; curso: string; profesor: string; evaluaciones: string; promedioVo2Max: string | null }>();

    const redondear = (v: string | null | undefined) => (v === null || v === undefined ? 0 : parseFloat(Number(v).toFixed(2)));

    return {
      totales: { profesores, cursos, estudiantes, salas, evaluaciones },
      promedioVo2Max: redondear(global?.promedio),
      distribucionValoracion,
      rendimientoPorCurso: porCurso.map((r) => ({
        cursoId: Number(r.cursoId),
        curso: r.curso,
        profesor: r.profesor,
        evaluaciones: Number(r.evaluaciones),
        promedioVo2Max: redondear(r.promedioVo2Max),
      })),
    };
  }

  /** Base de todas las consultas globales: participaciones cuya sala pertenece a un curso ACTIVO (alias `p`, `s`, `c`). */
  private participacionesDeCursosActivos() {
    return this.participacionRepository
      .createQueryBuilder('p')
      .innerJoin('p.sala', 's')
      .innerJoin('s.curso', 'c')
      .where('c.activo = :cursoActivo', { cursoActivo: true });
  }

  /** PDF de resultados de una sala (PROFESOR dueño o ADMIN). */
  async generarReportePdfSala(salaId: number, user: JwtPayload): Promise<{ buffer: Buffer; nombre: string }> {
    const sala = await this.access.assertSala(salaId, user);
    const resumen = await this.obtenerResumenSala(salaId, user);

    if (resumen.detalles.length === 0) {
      throw new NotFoundException('No hay registros de participaciones para generar el reporte de esta sala.');
    }

    const filas = resumen.detalles.map((p) => [
      `${p.estudiante?.nombre ?? ''} ${p.estudiante?.apellidos ?? ''}`.trim() || 'N/A',
      p.distanciaMetros !== null ? `${p.distanciaMetros} m` : fmtTiempo(p.tiempoSegundos),
      p.frecuenciaCardiacaFinal !== null ? String(p.frecuenciaCardiacaFinal) : '—',
      p.vo2MaxCalculado !== null ? String(p.vo2MaxCalculado) : 'N/A',
      p.valoracion ?? 'N/A',
    ]);

    const doc = this.pdf.documento(
      `Resultados — ${sala.titulo}`,
      `${sala.curso?.nombre ?? ''} · ${sala.tipoTest?.nombre ?? ''}`,
      [
        {
          text: `Evaluados: ${resumen.totalEvaluados}   ·   Promedio VO2 máx: ${resumen.promedioVo2Max} ml/kg/min`,
          bold: true,
          margin: [0, 0, 0, 10],
        },
        this.pdf.tabla(['Estudiante', 'Marca', 'FC final', 'VO2 máx', 'Valoración'], filas, ['*', 'auto', 'auto', 'auto', 'auto']),
      ],
    );

    return { buffer: await this.pdf.generar(doc), nombre: `reporte-sala-${salaId}.pdf` };
  }
}
