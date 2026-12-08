import type { ValueTransformer } from 'typeorm';

/** PostgreSQL devuelve DECIMAL/NUMERIC como string: lo convertimos a number al leer. */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | number | null) =>
    value === null || value === undefined ? null : parseFloat(String(value)),
};
