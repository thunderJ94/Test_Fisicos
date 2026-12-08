import { Injectable } from '@nestjs/common';

/* eslint-disable @typescript-eslint/no-explicit-any */

const FUENTES = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};

export const PDF_COLORES = {
  principal: '#301f4b',
  acento: '#5b14f0',
  gris: '#7e708a',
  encabezadoTabla: '#efebf5',
  borde: '#ded7ea',
};

/** Generación de PDFs con pdfmake (soporta la API 0.3.x y la clásica 0.2.x). */
@Injectable()
export class PdfService {
  /** Arma un documento A4 con encabezado de marca, título y pie con fecha. */
  documento(titulo: string, subtitulo: string, contenido: any[]): any {
    return {
      pageSize: 'A4',
      pageMargins: [40, 50, 40, 50],
      defaultStyle: { font: 'Helvetica', fontSize: 10, color: '#1e1232' },
      content: [
        { text: 'SISTEMA DE SEGUIMIENTO DE TEST FÍSICOS', fontSize: 9, bold: true, color: PDF_COLORES.acento, characterSpacing: 1 },
        { text: titulo, fontSize: 20, bold: true, color: PDF_COLORES.principal, margin: [0, 4, 0, 2] },
        { text: subtitulo, fontSize: 10, color: PDF_COLORES.gris, margin: [0, 0, 0, 14] },
        ...contenido,
      ],
      footer: (pagina: number, total: number) => ({
        columns: [
          { text: `Generado el ${new Date().toLocaleString('es-BO')}`, fontSize: 8, color: PDF_COLORES.gris },
          { text: `Página ${pagina} de ${total}`, fontSize: 8, color: PDF_COLORES.gris, alignment: 'right' },
        ],
        margin: [40, 0, 40, 0],
      }),
    };
  }

  /** Tabla con encabezado coloreado. `filas` ya viene como texto. */
  tabla(encabezados: string[], filas: string[][], anchos?: Array<string | number>): any {
    return {
      table: {
        headerRows: 1,
        widths: anchos ?? encabezados.map((_, i) => (i === 0 ? '*' : 'auto')),
        body: [
          encabezados.map((t) => ({ text: t, bold: true, fillColor: PDF_COLORES.encabezadoTabla, color: PDF_COLORES.principal })),
          ...filas,
        ],
      },
      layout: {
        hLineColor: () => PDF_COLORES.borde,
        vLineColor: () => PDF_COLORES.borde,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
    };
  }

  async generar(docDefinition: any): Promise<Buffer> {
    const nombreModulo = 'pdfmake';
    const mod: any = await import(nombreModulo);
    const pdfmake: any = mod.default ?? mod;

    if (typeof pdfmake.createPdf === 'function') {
      if (typeof pdfmake.setFonts === 'function') pdfmake.setFonts(FUENTES);
      else if (typeof pdfmake.addFonts === 'function') pdfmake.addFonts(FUENTES);
      const salida = await pdfmake.createPdf(docDefinition).getBuffer();
      return Buffer.from(salida);
    }

    const Printer: any = pdfmake;
    const printer = new Printer(FUENTES);
    return new Promise<Buffer>((resolve, reject) => {
      const doc = printer.createPdfKitDocument(docDefinition);
      const chunks: Uint8Array[] = [];
      doc.on('data', (c: Uint8Array) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (e: Error) => reject(e));
      doc.end();
    });
  }
}
