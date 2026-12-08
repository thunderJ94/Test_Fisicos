import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { ParticipacionesTest } from '../participaciones-test/entities/participaciones-test.entity.js';
import { PdfService } from '../common/pdf/pdf.service.js';
import { InsigniasService } from '../insignias/insignias.service.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';

const fmtTiempo = (s?: number | null) =>
  s === null || s === undefined ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const fmtFecha = (d: Date) => new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });

/** "Vista de consultas": un estudiante solo ve SUS datos (el id sale del JWT, nunca de la URL). */
@Injectable()
export class ConsultasService {
  constructor(
    @InjectRepository(Estudiante) private readonly estudiantes: Repository<Estudiante>,
    @InjectRepository(ParticipacionesTest) private readonly participaciones: Repository<ParticipacionesTest>,
    private readonly pdf: PdfService,
    private readonly insignias: InsigniasService,
  ) {}

  private async cargar(user: JwtPayload) {
    if (!user.estudianteId) {
      throw new ForbiddenException('Tu cuenta no está vinculada a ninguna ficha de estudiante');
    }
    const estudiante = await this.estudiantes.findOne({
      where: { idEstudiante: user.estudianteId, activo: true },
      relations: { curso: true },
    });
    if (!estudiante) throw new NotFoundException('Tu ficha de estudiante ya no está disponible');

    const registros = await this.participaciones.find({
      where: { estudianteId: estudiante.idEstudiante },
      relations: { sala: { tipoTest: true } },
      order: { fechaRegistro: 'DESC' },
    });
    return { estudiante, registros };
  }

  async misCalificaciones(user: JwtPayload) {
    const { estudiante, registros } = await this.cargar(user);

    const calificaciones = registros.map((p) => ({
      idParticipacion: p.idParticipacion,
      fecha: p.fechaRegistro,
      sala: p.sala?.titulo ?? '—',
      tipoTest: p.sala?.tipoTest?.nombre ?? '—',
      tiempoSegundos: p.tiempoSegundos,
      distanciaMetros: p.distanciaMetros,
      frecuenciaCardiacaFinal: p.frecuenciaCardiacaFinal,
      vo2MaxCalculado: p.vo2MaxCalculado,
      valoracion: p.valoracion,
    }));

    const conVo2 = registros.filter((p) => p.vo2MaxCalculado !== null);
    return {
      estudiante: {
        idEstudiante: estudiante.idEstudiante,
        nombre: estudiante.nombre,
        apellidos: estudiante.apellidos,
        curso: estudiante.curso?.nombre ?? null,
        gestion: estudiante.curso?.gestion ?? null,
      },
      resumen: {
        totalTests: registros.length,
        mejorVo2Max: conVo2.length ? Math.max(...conVo2.map((p) => Number(p.vo2MaxCalculado))) : null,
        ultimoVo2Max: conVo2[0]?.vo2MaxCalculado ?? null,
        ultimaValoracion: registros[0]?.valoracion ?? null,
      },
      insignias: await this.insignias.listarDeEstudiante(estudiante.idEstudiante),
      calificaciones,
    };
  }

  async miReportePdf(user: JwtPayload): Promise<{ buffer: Buffer; nombre: string }> {
    const { estudiante, registros } = await this.cargar(user);
    const nombreCompleto = `${estudiante.nombre} ${estudiante.apellidos}`;

    const contenido: unknown[] = [
      {
        text: `Curso: ${estudiante.curso?.nombre ?? '—'} (${estudiante.curso?.gestion ?? '—'})`,
        margin: [0, 0, 0, 10],
      },
    ];

    if (registros.length === 0) {
      contenido.push({ text: 'Todavía no tienes pruebas registradas.', italics: true });
    } else {
      contenido.push(
        this.pdf.tabla(
          ['Fecha', 'Prueba', 'Marca', 'FC', 'VO2 máx', 'Valoración'],
          registros.map((p) => [
            fmtFecha(p.fechaRegistro),
            p.sala?.tipoTest?.nombre ?? '—',
            p.distanciaMetros !== null ? `${p.distanciaMetros} m` : fmtTiempo(p.tiempoSegundos),
            p.frecuenciaCardiacaFinal !== null ? String(p.frecuenciaCardiacaFinal) : '—',
            p.vo2MaxCalculado !== null ? String(p.vo2MaxCalculado) : '—',
            p.valoracion ?? '—',
          ]),
          ['auto', '*', 'auto', 'auto', 'auto', 'auto'],
        ),
      );
    }

    const doc = this.pdf.documento(`Reporte personal — ${nombreCompleto}`, 'Resultados de pruebas físicas', contenido as object[]);
    return {
      buffer: await this.pdf.generar(doc),
      nombre: `reporte-${estudiante.nombre}-${estudiante.apellidos}.pdf`.replace(/[^\w.-]+/g, '_'),
    };
  }
}
