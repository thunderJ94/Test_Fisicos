import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { esRutaDocs } from './security-headers.js';

const igual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Basic Auth para /docs y /reference cuando se exponen en producción (comparación en tiempo constante). */
export function docsBasicAuth(usuario: string, password: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!esRutaDocs(req.path)) return next();
    const [tipo, valor] = (req.headers.authorization ?? '').split(' ');
    if (tipo === 'Basic' && valor) {
      const decodificado = Buffer.from(valor, 'base64').toString('utf8');
      const i = decodificado.indexOf(':');
      if (i > -1 && igual(decodificado.slice(0, i), usuario) && igual(decodificado.slice(i + 1), password)) return next();
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="Documentacion API", charset="UTF-8"');
    res.status(401).send('Autenticación requerida');
  };
}
