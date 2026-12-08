import { readFileSync } from 'node:fs';
import { MIGRACIONES } from './index.js';

describe('migraciones', () => {
  const fuente = ['1796428800000-BaselineEsquema.ts', '1796428860000-AuditoriaLogsAcceso.ts']
    .map((f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8'))
    .join('\n');

  it('están registradas en orden cronológico y con nombre terminado en timestamp', () => {
    const marcas = MIGRACIONES.map((M) => Number(new M().name.match(/(\d{13})$/)?.[1]));
    expect(marcas.every(Number.isFinite)).toBe(true);
    expect([...marcas].sort((a, b) => a - b)).toEqual(marcas);
  });
  it('no son destructivas: sin DROP TABLE, DROP COLUMN, TRUNCATE ni DELETE FROM', () => {
    expect(fuente).not.toMatch(/DROP\s+TABLE|DROP\s+COLUMN|TRUNCATE|DELETE\s+FROM/i);
  });
  it('crean tablas solo si no existen (idempotentes sobre una base ya creada con synchronize)', () => {
    const creates = fuente.match(/CREATE TABLE/g)?.length ?? 0;
    expect(creates).toBeGreaterThan(0);
    expect(fuente.match(/CREATE TABLE IF NOT EXISTS/g)?.length).toBe(creates);
  });
  it('logs_acceso queda sin clave foránea y con fechaHora timestamptz', () => {
    expect(fuente).toMatch(/contype = 'f'/);
    expect(fuente).toMatch(/TYPE timestamptz/);
  });
});
