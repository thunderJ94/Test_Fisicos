import { isIP } from 'node:net';

/** Valor aceptado por `app.set('trust proxy', …)` de Express (nunca `true`: confiaría en cualquier cabecera). */
export type TrustProxyValue = number | false | string;

const PRESETS = new Set(['loopback', 'linklocal', 'uniquelocal']);

/**
 * Interpreta TRUST_PROXY de forma segura.
 *  - vacío: en producción 1 salto (Render termina TLS en su balanceador); fuera de producción, sin proxy.
 *  - "false" / "0": no confiar en ninguna cabecera (se usa la IP del socket).
 *  - entero 1-10: número de saltos de proxy confiables, contados DESDE LA DERECHA de X-Forwarded-For.
 *    Lo que el cliente escriba a la izquierda de esos saltos se ignora.
 *  - lista separada por comas de IP/CIDR o presets (loopback, linklocal, uniquelocal).
 *  - "true" se rechaza a propósito: haría confiar en el valor más a la izquierda, que el cliente controla.
 */
export function parseTrustProxy(raw: string | undefined, production: boolean): TrustProxyValue {
  const valor = (raw ?? '').trim();
  if (valor === '') return production ? 1 : false;

  const minuscula = valor.toLowerCase();
  if (minuscula === 'false' || valor === '0') return false;
  if (minuscula === 'true') {
    throw new Error(
      'TRUST_PROXY=true no está permitido: confiaría en cabeceras X-Forwarded-For manipulables. Usa un número de saltos (p. ej. 1) o una lista de IP/CIDR.',
    );
  }
  if (/^\d+$/.test(valor)) {
    const saltos = Number(valor);
    if (saltos < 1 || saltos > 10) throw new Error('TRUST_PROXY debe estar entre 1 y 10 saltos.');
    return saltos;
  }

  const elementos = valor.split(',').map((e) => e.trim()).filter(Boolean);
  if (elementos.length === 0) throw new Error('TRUST_PROXY no es válido.');
  for (const e of elementos) {
    if (PRESETS.has(e.toLowerCase())) continue;
    const [direccion, prefijo, ...resto] = e.split('/');
    if (resto.length > 0 || !direccion || !isIP(direccion)) {
      throw new Error(`TRUST_PROXY contiene un valor no válido: "${e}".`);
    }
    if (prefijo !== undefined) {
      const max = isIP(direccion) === 4 ? 32 : 128;
      if (!/^\d+$/.test(prefijo) || Number(prefijo) > max) {
        throw new Error(`TRUST_PROXY contiene un prefijo CIDR no válido: "${e}".`);
      }
    }
  }
  return elementos.join(',');
}
