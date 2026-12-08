import type { NextFunction, Request, Response } from 'express';

/**
 * Cabeceras de seguridad HTTP equivalentes a las de Helmet (mismo conjunto por defecto), implementadas sin
 * dependencias nuevas para que `npm ci` funcione con el package-lock existente. Para usar Helmet oficial basta
 * con `npm i helmet` y sustituir esta función en main.ts por `helmet()`.
 *
 * La API solo devuelve JSON/PDF: su CSP es la más estricta posible. Las páginas de documentación (/docs, /reference)
 * necesitan scripts y estilos propios, por lo que usan una variante más laxa (y solo existen si se habilitan).
 * El widget de Cloudflare Turnstile se carga en el FRONTEND (Vercel), no en esta API; su CSP está en Frontend/vercel.json.
 */
const CSP_API = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const CSP_DOCS = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
  "img-src 'self' data: https:",
  "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "connect-src 'self' https:",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
].join('; ');

export const RUTAS_DOCS = ['/docs', '/reference'];

export const esRutaDocs = (path: string) =>
  RUTAS_DOCS.some((r) => path === r || path.startsWith(`${r}/`) || path.startsWith(`${r}-`));

export function securityHeaders(opciones: { production: boolean }) {
  return (req: Request, res: Response, next: NextFunction) => {
    res.removeHeader('X-Powered-By');
    res.setHeader('Content-Security-Policy', esRutaDocs(req.path) ? CSP_DOCS : CSP_API);
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Origin-Agent-Cluster', '?1');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Download-Options', 'noopen');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (opciones.production) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}
