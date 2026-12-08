# Test Físicos · Backend

API REST del **Sistema de Seguimiento de Test Físicos**, construida con **NestJS 12**, **TypeORM** y **PostgreSQL**. Todas las rutas llevan el prefijo `/api`.

> La guía completa (instalación, Docker, despliegue, seguridad, solución de problemas) está en el [README principal](../README.md). Este archivo resume lo propio del backend.

## Requisitos

- Node.js **≥ 22.12.0** (`engines` de `package.json`). El proyecto es ESM (`"type": "module"`).
- Una base PostgreSQL accesible.
- Un widget de Cloudflare Turnstile (la **Secret Key** va en `TURNSTILE_SECRET_KEY`).

## Puesta en marcha

Ejecuta todo desde la carpeta `Backend/`.

```bash
cp .env.example .env          # edita los valores (ver README principal, sección 6)
npm ci                        # instala dependencias
npm run build                 # compila a dist/
npm run migration:run         # aplica las migraciones de TypeORM
npm run start:dev             # desarrollo con recarga → http://localhost:3000/api
```

> `.env.example` trae `NODE_ENV=production`. Para trabajar en local cambia a `NODE_ENV=development` (permite PostgreSQL local sin TLS y activa la documentación por defecto). Comprueba el servicio con `GET http://localhost:3000/api/health`.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run build` | Compila con `nest build` a `dist/` |
| `npm run start` / `start:dev` / `start:debug` | Inicia con Nest (normal / recarga / depuración) |
| `npm run start:prod` | Ejecuta `node dist/main.js` (requiere haber compilado) |
| `npm run migration:run` | Aplica migraciones pendientes (`node dist/database/migrate.js up`) |
| `npm run migration:show` | Indica si la base está al día |
| `npm run migration:revert` | Revierte la última migración |
| `npm test` / `test:watch` / `test:cov` | Pruebas unitarias con Vitest / modo watch / cobertura |
| `npm run test:e2e` | Pruebas E2E (solo existe una plantilla; ver README principal, sección 14) |
| `npm run lint` | `oxlint --type-aware src/ test/` |
| `npm run format` | Prettier (reescribe `src` y `test`) |
| `npm run deploy` | `nest deploy` (Mau de NestJS). No forma parte del procedimiento documentado ni verificado |

## Variables de entorno

Definidas en `.env.example` y validadas al arrancar en `src/config/env.validation.ts`. En producción el servidor **no arranca** si falta algo crítico.

| Variable | Obligatoria | Resumen |
|---|---|---|
| `NODE_ENV` | No (`development`) | `development`, `production` o `test` |
| `PORT` | No (`3000`) | Puerto de escucha |
| `DATABASE_URL` | Sí en producción | Cadena PostgreSQL (**secreto**) |
| `RUN_MIGRATIONS` | No | `true` aplica migraciones al arrancar |
| `JWT_SECRET` | Sí | Firma de tokens (**secreto**; ≥ 32 caracteres en producción) |
| `JWT_EXPIRES_IN` | No (`1h`) | Vigencia del token |
| `FRONTEND_URL` | Sí en producción | Origen permitido por CORS |
| `ADMIN_USER`, `ADMIN_PASSWORD`, `ADMIN_NOMBRE` | Solo si no existe un ADMIN | Administrador inicial (`ADMIN_PASSWORD` es **secreto**) |
| `TURNSTILE_SECRET_KEY` | Sí en producción | Secret Key privada de Turnstile |
| `TURNSTILE_EXPECTED_HOSTNAME` | Recomendada | Hostname del frontend (sin protocolo ni puerto) |
| `ENABLE_API_DOCS`, `DOCS_USER`, `DOCS_PASSWORD` | Opcionales | Swagger/Scalar; `DOCS_PASSWORD` obligatoria si se activan en producción |

Soportadas por el código pero ausentes en `.env.example`: `DATABASE_URL_UNPOOLED`, `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`, `DB_SSL`, `DB_SSL_CA`, `DB_POOL_MAX`, `CORS_ORIGINS`, `TRUST_PROXY`, `TURNSTILE_EXPECTED_ACTION`, `RATE_LIMIT_GENERAL_MAX`, `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_LOGIN_FALLOS_MAX`. Su detalle está en la [sección 6.1 del README principal](../README.md#61-backend--backendenv).

**Nunca subas `.env` al repositorio.**

## Base de datos y migraciones

- `synchronize` está **desactivado**: el esquema solo cambia con migraciones.
- Migraciones **vigentes**: `src/database/migrations/` (`BaselineEsquema` y `AuditoriaLogsAcceso`). Si añades una, agrégala también a la lista `MIGRACIONES` de `src/database/migrations/index.ts`.
- `Backend/migrations/*.sql` son **históricos**: ya están incorporados en la migración base y **no hay que ejecutarlos** (ver `migrations/README.md`).
- TLS: el certificado siempre se verifica; en producción el TLS es obligatorio.
- Al arrancar se siembran los roles, los tipos de test (Rockport y Cooper) y el administrador inicial si aún no existe ninguno.

## Docker

`Dockerfile` en dos etapas (`node:22-bookworm-slim`): compila y luego ejecuta `node dist/main.js` exponiendo el puerto 3000. Desde la raíz del repositorio se levanta junto al frontend con `docker compose up -d --build`; ver la [sección 9 del README principal](../README.md#9-ejecución-con-docker-compose). Para migrar dentro de Docker: `docker compose run --rm backend npm run migration:run`.

## Documentación de la API

Con `ENABLE_API_DOCS=true` (por defecto activa fuera de producción): Swagger UI en `/docs` y Scalar en `/reference` (sin el prefijo `/api`). En producción exigen Basic Auth (`DOCS_USER`/`DOCS_PASSWORD`).

## Estructura de `src/`

```text
src/
├── main.ts / app.module.ts
├── auth/            # login, JWT, guards, roles, Turnstile, rate limit, auditoría, recuperación
├── config/          # validación de entorno, BD/TLS, CORS, proxy
├── common/          # control de acceso por datos, cabeceras, Basic Auth de docs, PDF, reglas
├── database/        # data-source, migrate.ts y migraciones TypeORM
├── profesores/  estudiantes/  cursos/  rol/  tipo-test/
├── sala-test/  participaciones-test/  calculos/
├── estadisticas/  consultas/  insignias/
└── health/          # GET /api/health y /api/health/live
```

## Seguridad

Guards globales (límite de solicitudes → JWT → roles, **denegar por defecto**), validación estricta de DTO, bcrypt, Turnstile, CORS con lista blanca, cabeceras de seguridad, TLS verificado hacia PostgreSQL y auditoría de accesos. Detalle y recomendaciones en la [sección 11 del README principal](../README.md#11-seguridad).
