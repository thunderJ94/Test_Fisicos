import type { TipoPrueba } from '../types';

export function calcularEdad(fechaNacimiento: string): number | null {
  if (!fechaNacimiento) return null;
  const nac = new Date(fechaNacimiento + (fechaNacimiento.length <= 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(nac.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

/** IMC a partir de peso (kg) y estatura (cm). */
export function calcularIMC(pesoKg: number, estaturaCm: number): number | null {
  if (!pesoKg || !estaturaCm) return null;
  const m = estaturaCm / 100;
  return pesoKg / (m * m);
}

export function clasificarIMC(imc: number | null): string {
  if (imc === null) return '—';
  if (imc < 18.5) return 'Bajo peso';
  if (imc < 25) return 'Normal';
  if (imc < 30) return 'Sobrepeso';
  return 'Obesidad';
}

export function formatFecha(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function hoyISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** "15:30" -> 930 s · "15" -> 900 s · "15,5" -> 930 s. Devuelve null si no es válido. */
export function parseTiempo(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!t) return null;
  if (t.includes(':')) {
    const [m, s] = t.split(':');
    const min = Number(m);
    const seg = Number(s);
    if (!Number.isFinite(min) || !Number.isFinite(seg) || seg < 0 || seg >= 60 || min < 0) return null;
    const total = min * 60 + seg;
    return total > 0 ? Math.round(total) : null;
  }
  const min = Number(t);
  if (!Number.isFinite(min) || min <= 0) return null;
  return Math.round(min * 60);
}

export function formatTiempo(segundos?: number | null): string {
  if (segundos === null || segundos === undefined) return '—';
  const m = Math.floor(segundos / 60);
  const s = Math.round(segundos % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function detectarTipoPrueba(nombre?: string | null): TipoPrueba {
  return (nombre ?? '').toLowerCase().includes('cooper') ? 'COOPER' : 'ROCKPORT';
}

export function nombreCompleto(e?: { nombre?: string; apellidos?: string } | null): string {
  if (!e) return 'Sin nombre';
  return `${e.nombre ?? ''} ${e.apellidos ?? ''}`.trim() || 'Sin nombre';
}

export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
