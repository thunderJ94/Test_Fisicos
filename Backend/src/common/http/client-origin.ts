import { isIP } from 'node:net';

export const MAX_USER_AGENT = 512;

/** "::ffff:203.0.113.7" → "203.0.113.7". Devuelve null si no es una IP válida. */
export function normalizarIp(valor: string | undefined | null): string | null {
  if (!valor) return null;
  const limpio = valor.trim().replace(/^::ffff:/i, '');
  return isIP(limpio) ? limpio : null;
}

interface PeticionMinima {
  ip?: string;
  socket?: { remoteAddress?: string };
  headers: Record<string, string | string[] | undefined>;
}

/**
 * IP y navegador de origen.
 * `req.ip` ya respeta `trust proxy` (ver TRUST_PROXY en main.ts): Express cuenta los saltos confiables desde la
 * derecha de X-Forwarded-For, así que un valor inventado por el cliente a la izquierda no se usa. Aquí NUNCA se
 * lee X-Forwarded-For directamente.
 */
export function obtenerOrigen(req: PeticionMinima): { ip: string; browser: string } {
  const ip = normalizarIp(req.ip) ?? normalizarIp(req.socket?.remoteAddress) ?? 'unknown';
  const ua = req.headers['user-agent'];
  const browser = (Array.isArray(ua) ? ua[0] : ua)?.trim().slice(0, MAX_USER_AGENT) || 'unknown';
  return { ip, browser };
}
