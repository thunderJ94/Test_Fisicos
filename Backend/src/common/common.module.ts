import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Curso } from '../cursos/entities/curso.entity.js';
import { Estudiante } from '../estudiantes/entities/estudiante.entity.js';
import { SalaTest } from '../sala-test/entities/sala-test.entity.js';
import { AccessService } from './access/access.service.js';
import { PdfService } from './pdf/pdf.service.js';

/** Servicios transversales disponibles en toda la app (control de propiedad de datos y generación de PDFs). */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Curso, Estudiante, SalaTest])],
  providers: [AccessService, PdfService],
  exports: [AccessService, PdfService],
})
export class CommonModule {}
