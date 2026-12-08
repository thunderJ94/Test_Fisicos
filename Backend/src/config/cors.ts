/** Orígenes locales de desarrollo (Vite dev y preview). Solo se añaden fuera de producción. */
const ORIGENES_LOCALES = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

/** Normaliza una URL a su origen exacto (esquema + host + puerto). Lanza si no es http(s) válido. */
export function normalizarOrigen(valor: string): string {
  let url: URL;
  try {
    url = new URL(valor.trim());
  } catch {
    throw new Error(`Origen CORS no válido: "${valor}". Usa una URL completa, p. ej. https://mi-app.vercel.app`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`Origen CORS no válido: "${valor}" (solo http/https).`);
  }
  return url.origin;
}

/**
 * Lista blanca de orígenes a partir de FRONTEND_URL y CORS_ORIGINS (separados por comas).
 * Coincidencia EXACTA: no hay comodines. En producción tampoco se aceptan orígenes http (salvo localhost explícito).
 */
export function construirOrigenesPermitidos(env: Record<string, string | undefined>, production: boolean): string[] {
  const candidatos = [env.FRONTEND_URL, ...(env.CORS_ORIGINS ?? '').split(',')]
    .map((v) => v?.trim())
    .filter((v): v is string => !!v);

  const origenes = new Set<string>();
  for (const c of candidatos) {
    if (c.includes('*')) throw new Error(`CORS no admite comodines ("${c}"). Indica los orígenes exactos.`);
    const origen = normalizarOrigen(c);
    if (production && origen.startsWith('http://') && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen)) {
      throw new Error(`En producción el origen CORS debe usar https: "${origen}".`);
    }
    origenes.add(origen);
  }
  if (!production) for (const o of ORIGENES_LOCALES) origenes.add(o);
  return [...origenes];
}

type OrigenCallback = (error: Error | null, permitir?: boolean) => void;

/** Opciones para `app.enableCors`. Un origen no autorizado simplemente no recibe cabeceras CORS (el navegador lo bloquea). */
export function construirOpcionesCors(permitidos: string[]) {
  const lista = new Set(permitidos);
  return {
    origin: (origen: string | undefined, callback: OrigenCallback) => {
      if (!origen) return callback(null, true);
      callback(null, lista.has(origen));
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    exposedHeaders: ['Content-Disposition'],
    credentials: false,
    maxAge: 600,
    optionsSuccessStatus: 204,
  };
}
