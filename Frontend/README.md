# Test Físicos · Frontend

Interfaz web del **Sistema de Seguimiento de Test Físicos**: **React 19 + Vite + TypeScript + Tailwind CSS 4**, con React Router, Axios, Recharts y lucide-react.

> La guía completa (instalación, Docker, despliegue, seguridad) está en el [README principal](../README.md). Este archivo resume lo propio del frontend.

## Requisitos

- Node.js **≥ 20.19.0** (`engines` de `package.json`; con Node 22.12+ cumples también el requisito del backend).
- El backend en ejecución (por defecto `http://localhost:3000`).
- Una **Site Key** pública de Cloudflare Turnstile.

## Puesta en marcha

Ejecuta todo desde la carpeta `Frontend/`.

```bash
cp .env.example .env     # completa VITE_API_URL y VITE_TURNSTILE_SITE_KEY
npm ci
npm run dev              # http://localhost:5173
```

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_API_URL` | Opcional en desarrollo (por defecto `http://localhost:3000/api`); **sin valor por defecto en producción** | URL base de la API, **incluyendo `/api`**. Pública |
| `VITE_TURNSTILE_SITE_KEY` | Sí | Site Key **pública** de Turnstile. Sin ella no se puede iniciar sesión |

Las variables `VITE_*` se incrustan **al compilar** y quedan visibles en el navegador: nunca pongas secretos aquí. La **Secret Key** de Turnstile pertenece solo al backend. Si cambias una variable, recompila o reconstruye la imagen.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite (puerto 5173) |
| `npm run typecheck` | `tsc -p tsconfig.app.json --noEmit` |
| `npm run build` | `tsc -b && vite build` → genera `dist/` |
| `npm run preview` | Sirve `dist/` localmente (puerto 4173 por defecto) |

No hay pruebas ni lint definidos en este paquete.

## Rutas por rol

| Rol | Rutas |
|---|---|
| Público | `/login` |
| Cualquier sesión | `/cambiar-password` (obligatoria tras un restablecimiento por el administrador) |
| ADMIN | `/admin`, `/admin/profesores`, `/admin/logs`, `/cursos`, `/estudiantes`, `/estadisticas` |
| PROFESOR | `/dashboard`, `/cursos`, `/estudiantes`, `/estadisticas`, `/tests`, `/tests/cooper/:salaId` |
| ESTUDIANTE | `/consultas` |

La protección por rol en el frontend es solo de experiencia de usuario; la seguridad real la aplica el backend con `@Roles`.

## Conexión con el backend

`src/services/api.ts` crea la instancia de Axios (timeout 20 s), añade `Authorization: Bearer <token>` y, ante un `401` en una ruta protegida, borra la sesión y redirige al login. El token se guarda en `localStorage`.

| Servicio | Endpoints que usa |
|---|---|
| `auth.service` | `POST /auth/login`, `POST /auth/cambiar-password`, `POST /auth/logout` |
| `admin.service` | `GET/POST /profesores`, `PATCH/DELETE /profesores/:id`, `PATCH /profesores/:id/desbloquear`, `POST /recuperacion/profesores/:id/restablecer`, `GET /auth/logs-acceso`, `GET /estadisticas/generales` |
| `cursos.service` | `GET /cursos` (ADMIN) o `GET /cursos/profesor/:id` (PROFESOR), `POST /cursos`, `PATCH/DELETE /cursos/:id` |
| `estudiantes.service` | `GET /estudiantes/curso/:cursoId`, `POST /estudiantes`, `PATCH/DELETE /estudiantes/:id`, `GET /insignias/estudiante/:id`, rutas `/auth/cuenta-estudiante…` |
| `tests.service` | `GET /tipo-test`, `GET /sala-test/curso/:cursoId`, `GET /sala-test/:id`, `POST /sala-test`, `PATCH /sala-test/:id/cerrar`, `GET /participaciones-test/sala/:salaId`, `POST /participaciones-test` |
| `estadisticas.service` | `GET /estadisticas/curso/:salaId` y `/pdf` |
| `consultas.service` | `GET /consultas/mis-calificaciones`, `GET /consultas/mi-reporte-pdf` |

## Docker, Nginx y Vercel

- **`Dockerfile`**: compila con Vite (recibe `VITE_API_URL` y `VITE_TURNSTILE_SITE_KEY` como argumentos de construcción) y sirve `dist/` con `nginx:alpine` en el puerto 80. `.dockerignore` excluye `.env`, así que **Docker no lee `Frontend/.env`**: las variables se pasan desde el `.env` de la raíz mediante `docker-compose.yml` (se publica en <http://localhost:8080>).
- **`nginx.conf`**: fallback a `index.html` para la SPA y caché de estáticos.
- **`vercel.json`**: framework `vite`, `npm ci`, `npm run build`, salida `dist`, *rewrite* SPA y cabeceras de seguridad. Su CSP está en modo `Report-Only` y su `connect-src` solo permite `'self'`, `https://*.onrender.com` y `https://challenges.cloudflare.com`; si tu backend usa otro dominio, añádelo antes de volverla obligatoria.

Pasos de despliegue detallados: [sección 10 del README principal](../README.md#10-despliegue-en-producción).

## Estructura de `src/`

```text
src/
├── App.tsx, main.tsx     # rutas protegidas por rol y punto de entrada
├── pages/                # pantallas (y pages/admin/)
├── components/           # ui/, layout/, auth/ (Turnstile), cursos/, estudiantes/, insignias/, admin/
├── services/             # api.ts (Axios) y un servicio por módulo
├── context/              # AuthContext, ToastContext
├── hooks/  utils/  config/  types/
└── index.css             # Tailwind y tema (@theme)
```

## Paleta y estilos

Tailwind 4 con la paleta definida en `src/index.css` dentro de `@theme` (escala `brand-*` y acento `accent-*`); cambiar esos valores recolorea toda la aplicación. La tipografía se carga desde Google Fonts (`Plus Jakarta Sans`).
