<div align="center">

# Sistema de Seguimiento de Test Físicos

Aplicación web para registrar pruebas de condición física (**Test de Rockport** y **Test de Cooper**), calcular el VO₂ máx de cada estudiante y consultar estadísticas, reportes PDF e insignias.

![NestJS](https://img.shields.io/badge/Backend-NestJS-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/Base%20de%20datos-PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

</div>

> **Repositorio:** <https://github.com/thunderJ94/Test_Fisicos>
>
> Este README se redactó analizando el código del repositorio. No se declara nada que no esté en los archivos (ver [Estado de verificación](#estado-de-verificación)).

---

## Tabla de contenidos

1. [Presentación del proyecto](#1-presentación-del-proyecto)
2. [Tecnologías utilizadas](#2-tecnologías-utilizadas)
3. [Arquitectura del sistema](#3-arquitectura-del-sistema)
4. [Requisitos previos](#4-requisitos-previos)
5. [Clonar el repositorio](#5-clonar-el-repositorio)
6. [Variables de entorno](#6-variables-de-entorno)
7. [Configuración de PostgreSQL y migraciones](#7-configuración-de-postgresql-y-migraciones)
8. [Instalación y ejecución local](#8-instalación-y-ejecución-local)
9. [Ejecución con Docker Compose](#9-ejecución-con-docker-compose)
10. [Despliegue en producción](#10-despliegue-en-producción)
11. [Seguridad](#11-seguridad)
12. [Documentación de la API (Swagger y Scalar)](#12-documentación-de-la-api-swagger-y-scalar)
13. [Módulos y funcionalidades](#13-módulos-y-funcionalidades)
14. [Pruebas y calidad del código](#14-pruebas-y-calidad-del-código)
15. [Solución de problemas frecuentes](#15-solución-de-problemas-frecuentes)
16. [Estructura del proyecto](#16-estructura-del-proyecto)
17. [Licencia y contribuciones](#17-licencia-y-contribuciones)
18. [Estado de verificación](#estado-de-verificación)

---

## 1. Presentación del proyecto

### Descripción

El **Sistema de Seguimiento de Test Físicos** permite a un profesor organizar sus cursos y estudiantes, aplicar pruebas físicas de resistencia aeróbica y obtener automáticamente el **VO₂ máx** y una **valoración** (Excelente, Bueno, Regular, etc.). Los estudiantes pueden consultar sus propios resultados y un administrador gestiona las cuentas de los profesores y audita los accesos. El texto de `Frontend/index.html` lo orienta a clases de *Educación Física*.

### Problema que busca resolver

Registrar a mano los tiempos, distancias y frecuencias cardíacas de cada estudiante, calcular el VO₂ máx con fórmulas y llevar el historial por curso es lento y propenso a errores. El sistema centraliza los datos, aplica los cálculos de forma uniforme y genera reportes.

### Objetivos principales

- Gestionar cursos y estudiantes por profesor.
- Registrar pruebas Rockport y Cooper y calcular VO₂ máx y valoración automáticamente.
- Advertir o bloquear pruebas cuando la ficha médica del estudiante lo aconseje.
- Mostrar estadísticas por sala de test y globales, y exportar reportes en PDF.
- Dar a cada estudiante acceso a sus calificaciones, reporte e insignias.
- Controlar el acceso por roles y dejar un registro de auditoría de accesos.

### Funcionalidades implementadas

| Área | Qué hace (según el código) |
|---|---|
| Autenticación | Login con **usuario + contraseña + Cloudflare Turnstile**, JWT, cierre de sesión registrado, cambio obligatorio de contraseña temporal |
| Cursos y estudiantes | CRUD con baja lógica (`activo = false`) |
| Salas de test | Una sala vincula un curso con un tipo de test; se pueden editar y cerrar |
| Participaciones | Registro de resultado por estudiante y sala (uno por estudiante/sala; si existe, se reemplaza) |
| Cálculos | VO₂ máx y valoración para Rockport y Cooper |
| Restricciones médicas | `BLOQUEO` o `ADVERTENCIA` según restricciones y observaciones médicas del estudiante |
| Estadísticas | Resumen por sala, estadísticas generales (ADMIN) y PDF por sala |
| Insignias | 5 insignias automáticas |
| Consultas del estudiante | Mis calificaciones y reporte PDF personal |
| Administración | Alta, edición, bloqueo/desbloqueo y baja de profesores; restablecimiento de contraseñas; panel de logs de acceso |
| Salud del servicio | `GET /api/health` y `GET /api/health/live` |

### Tipos de usuarios

| Rol | Responsabilidades |
|---|---|
| **ADMIN** | Crea y gestiona cuentas de profesores (`/api/profesores`), restablece sus contraseñas, consulta logs de acceso y estadísticas generales; puede ver cursos, estudiantes y salas de cualquier profesor. **No puede crear cursos** (`POST /api/cursos` es solo PROFESOR). Se crea automáticamente al arrancar a partir de `ADMIN_USER`/`ADMIN_PASSWORD`. |
| **PROFESOR** | Crea y gestiona **sus** cursos, estudiantes y salas de test; registra pruebas; consulta estadísticas y PDF; crea cuentas de usuario para sus estudiantes y restablece sus contraseñas. |
| **ESTUDIANTE** | Solo consulta su ficha, calificaciones, reporte PDF e insignias (`/api/consultas/*`). |

> No existe registro público de cuentas: los profesores los crea el ADMIN y los usuarios de estudiantes los crean el profesor o el ADMIN.

### Capturas de pantalla

El repositorio **no contiene imágenes de la interfaz** (solo `Frontend/public/favicon.svg`), por lo que no se incluyen capturas.

---

## 2. Tecnologías utilizadas

Las versiones son los **rangos declarados** en los `package.json` y Dockerfiles; la versión instalada exacta la fija cada `package-lock.json`.

### Frontend (`Frontend/`)

| Tecnología | Versión | Para qué se usa |
|---|---|---|
| React | ^19.3.1 | Interfaz de usuario |
| Vite | ^6.0.7 | Servidor de desarrollo y compilación |
| TypeScript | ~5.7.2 | Tipado estático |
| Tailwind CSS | ^4.0.0 (`@tailwindcss/vite`) | Estilos |
| React Router | ^7.18.6 | Rutas de la SPA y rutas protegidas por rol |
| Axios | ^1.21.1 | Cliente HTTP con interceptor JWT |
| Recharts | ^2.15.0 | Gráficas |
| lucide-react | ^0.468.0 | Iconos |

### Backend (`Backend/`)

| Tecnología | Versión | Para qué se usa |
|---|---|---|
| NestJS | ^12.5.1 | Framework de la API REST |
| TypeScript | ^6.0.2 | Tipado (el proyecto es ESM: `"type": "module"`) |
| TypeORM | ^1.1.3 | Acceso a datos y migraciones |
| pg | ^8.23.1 | Driver de PostgreSQL |
| class-validator / class-transformer | ^0.15.1 / ^0.5.1 | Validación y transformación de DTOs |
| @nestjs/swagger | ^12.1.2 | Documentación OpenAPI (Swagger UI) |
| @scalar/nestjs-api-reference | ^1.2.37 | Referencia de API (Scalar) |
| pdfmake | ^0.3.14 | Generación de reportes PDF |
| Vitest | ^4.1.2 | Pruebas |
| oxlint | ^1.58.0 | Lint |

### Base de datos

| Tecnología | Detalle |
|---|---|
| PostgreSQL | El código no fija una versión mínima. `.env.example` y los comentarios mencionan **Neon** como proveedor. Migraciones con TypeORM (`synchronize: false`). |

### Infraestructura y despliegue

| Tecnología | Detalle |
|---|---|
| Docker / Docker Compose | `Backend/Dockerfile`, `Frontend/Dockerfile`, `docker-compose.yml` |
| Imágenes base | `node:22-bookworm-slim` (compilación y backend), `nginx:alpine` (sirve el frontend compilado) |
| Nginx | `Frontend/nginx.conf`: SPA con `try_files` y caché de estáticos |
| Vercel | `Frontend/vercel.json` (build, salida `dist`, rewrites SPA, cabeceras) |
| Render | Mencionado en comentarios del código (proxy, health checks) y en `.env.example`; **no hay archivo de configuración de Render** en el repo |

### Seguridad

JWT (HS256) · bcrypt (10 rondas) · RBAC con guards globales · Cloudflare Turnstile · CORS con lista blanca · cabeceras de seguridad HTTP · limitación de solicitudes · TLS verificado hacia PostgreSQL · Basic Auth para la documentación en producción. Detalle en la [sección 11](#11-seguridad).

---

## 3. Arquitectura del sistema

```mermaid
flowchart LR
    U["Navegador del usuario"]

    subgraph FE["Frontend (React + Vite)"]
        SPA["SPA estática<br/>Vercel o contenedor Nginx"]
    end

    subgraph BE["Backend (NestJS) · prefijo /api"]
        G["Guards globales:<br/>RateLimit → JWT → Roles"]
        C["Controladores y servicios"]
        T["TypeORM"]
    end

    DB[("PostgreSQL<br/>TLS en producción")]
    CF["Cloudflare Turnstile"]

    U -->|"carga HTML/JS/CSS"| SPA
    U -->|"widget (Site Key pública)"| CF
    U -->|"API REST (JSON/PDF)<br/>Authorization: Bearer JWT"| G
    G --> C --> T --> DB
    C -->|"siteverify (Secret Key privada)"| CF
```

**Cómo funciona:**

- **Frontend:** SPA en React. Es solo contenido estático: ni Vercel ni Nginx hacen de proxy hacia el backend. El **navegador** llama directamente a la API usando `VITE_API_URL`, que se incrusta **en tiempo de compilación**.
- **Backend:** API REST NestJS con prefijo global `/api`. Antes de llegar a un controlador, cada solicitud pasa por tres guards globales: límite de solicitudes → verificación del JWT (y de la cuenta en la BD) → verificación de rol. Un endpoint sin `@Roles(...)` ni `@Public()` se **deniega por defecto**.
- **Base de datos:** PostgreSQL. El esquema lo crean las migraciones de TypeORM; la aplicación nunca lo sincroniza sola.
- **Turnstile:** el navegador resuelve el desafío con la *Site Key* pública; el backend valida el token con la *Secret Key* privada antes de revisar credenciales.
- **Docker:** `docker-compose.yml` levanta dos contenedores: backend y frontend (Nginx). **No incluye PostgreSQL.**

---

## 4. Requisitos previos

| Herramienta | Versión mínima | Fuente |
|---|---|---|
| Node.js (Backend) | **22.12.0** | `Backend/package.json` → `engines` |
| Node.js (Frontend) | **20.19.0** | `Frontend/package.json` → `engines` |
| npm | El que incluye Node | Se usa `npm ci` / `npm install` |
| Git | Cualquier versión reciente | Para clonar |

Como ambas aplicaciones se usan en el mismo equipo, **usa Node.js 22.12 o superior** (cumple los dos requisitos).

| Escenario | Necesitas además |
|---|---|
| **Ejecución local** | PostgreSQL accesible (local o en la nube), una cuenta gratuita de Cloudflare para crear un widget Turnstile |
| **Docker Compose** | Docker y Docker Compose v2 (`docker compose`), una base PostgreSQL accesible desde el contenedor (el compose no la incluye) |
| **Producción** | Un servicio para el frontend estático (p. ej. Vercel), uno para el backend Node (p. ej. Render), una base PostgreSQL con TLS (p. ej. Neon), un widget Turnstile, y HTTPS en ambos dominios |

---

## 5. Clonar el repositorio

```bash
git clone https://github.com/thunderJ94/Test_Fisicos.git
cd Test_Fisicos
```

---

## 6. Variables de entorno

Hay dos archivos de ejemplo. **Nunca subas los `.env` reales** (el `.gitignore` ya los excluye; solo se versionan los `.env.example`).

```bash
# Desde la raíz del repositorio
cp Backend/.env.example Backend/.env
cp Frontend/.env.example Frontend/.env
```

En Windows (PowerShell): `Copy-Item Backend\.env.example Backend\.env` y `Copy-Item Frontend\.env.example Frontend\.env`.

### 6.1 Backend — `Backend/.env`

El backend **valida el entorno al arrancar** (`src/config/env.validation.ts`). Con `NODE_ENV=production`, si falta o es inseguro algo crítico, **el servidor no arranca** y muestra la lista de errores (sin revelar valores).

> ⚠️ `Backend/.env.example` trae `NODE_ENV=production`. Para ejecutar en tu computadora sin TLS hacia PostgreSQL, cambia a `NODE_ENV=development` (ver [sección 8](#8-instalación-y-ejecución-local)).

**Variables incluidas en `.env.example`:**

| Variable | Para qué sirve | ¿Obligatoria? | Público / secreto | Qué debes poner |
|---|---|---|---|---|
| `NODE_ENV` | `development`, `production` o `test`. En `production` se activan validaciones estrictas, HSTS, TLS obligatorio a la BD, docs desactivadas por defecto | Opcional (por defecto `development`) | Público | `development` en local; `production` al desplegar |
| `PORT` | Puerto de escucha del servidor | Opcional (por defecto `3000`) | Público | `3000` salvo que tu plataforma indique otro |
| `DATABASE_URL` | Cadena de conexión PostgreSQL | **Sí** en producción. En desarrollo puedes usar `DB_HOST/DB_USER/DB_NAME` en su lugar | **Secreto** (contiene la contraseña) | `postgresql://USUARIO:PASSWORD@HOST/NOMBRE_BD?sslmode=require` |
| `RUN_MIGRATIONS` | Si es `true`, el backend aplica las migraciones pendientes **al arrancar** | Opcional (el ejemplo trae `false`) | Público | `false` si migras con `npm run migration:run`; `true` para migrar al iniciar |
| `JWT_SECRET` | Clave con la que se firman los tokens JWT | **Sí** | **Secreto** | Cadena aleatoria. En producción: **≥ 32 caracteres** y no puede ser el valor de ejemplo |
| `JWT_EXPIRES_IN` | Vigencia del token (`900`, `30m`, `1h`, `1d`…) | Opcional (por defecto `1h`) | Público | `1h` |
| `FRONTEND_URL` | Origen del frontend permitido por CORS | **Sí** en producción | Público | URL completa del frontend, p. ej. `https://mi-app.vercel.app` (sin comodines) |
| `ADMIN_USER` | Usuario del administrador inicial | Obligatoria **solo si aún no existe ningún ADMIN** | Semipúblico (es un nombre de usuario) | 3–150 caracteres, sin espacios (se guarda en minúsculas) |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial | Igual que `ADMIN_USER` (deben definirse juntas) | **Secreto** | Contraseña propia que cumpla la política (ver [sección 11](#11-seguridad)) |
| `ADMIN_NOMBRE` | Nombre visible del administrador | Opcional (por defecto `Administrador`) | Público | Tu nombre o `Administrador` |
| `TURNSTILE_SECRET_KEY` | **Secret Key** privada del widget de Cloudflare Turnstile | **Sí** en producción. Si falta, el login se rechaza siempre | **Secreto** | La Secret Key de tu widget |
| `TURNSTILE_EXPECTED_HOSTNAME` | Hostname para el que debe haberse emitido el token | Opcional, **recomendada** en producción | Público | Hostname del **frontend**, sin `https://` ni puerto (p. ej. `mi-app.vercel.app`; en local `localhost`) |
| `ENABLE_API_DOCS` | Activa Swagger y Scalar | Opcional. Por defecto: `false` en producción, `true` fuera de ella | Público | `false` en producción salvo que la necesites |
| `DOCS_USER` | Usuario de Basic Auth de la documentación | Opcional (por defecto `docs`) | Semipúblico | Un usuario propio |
| `DOCS_PASSWORD` | Contraseña de Basic Auth de la documentación | **Obligatoria** si `ENABLE_API_DOCS=true` en producción | **Secreto** | Contraseña larga y única |

**Otras variables soportadas por el código (no aparecen en `.env.example`):**

| Variable | Para qué sirve | Valor por defecto / regla |
|---|---|---|
| `DATABASE_URL_UNPOOLED` | Conexión directa que usan **solo las migraciones** (recomendada con Neon si `DATABASE_URL` pasa por pooler) | Si no existe, se usa `DATABASE_URL` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Alternativa a `DATABASE_URL` (solo si ésta no está definida) | `DB_HOST` por defecto `localhost`, `DB_PORT` `5432`. Sin `DATABASE_URL` se exigen `DB_HOST`, `DB_USER` y `DB_NAME` |
| `DB_SSL` | `true` fuerza TLS; `false` lo desactiva | `false` **no está permitido en producción** |
| `DB_SSL_CA` | Certificado de la CA (PEM; admite `\n` literales) para verificar el servidor | Opcional |
| `DB_POOL_MAX` | Máximo de conexiones del pool | `10`; debe ser entero positivo |
| `CORS_ORIGINS` | Orígenes CORS adicionales, separados por comas | Coincidencia exacta; sin comodines; en producción deben ser `https` (salvo `localhost`) |
| `TRUST_PROXY` | Saltos de proxy de confianza para obtener la IP real | Vacío: `1` en producción, sin proxy fuera de ella. Admite número (1–10), `false`/`0`, lista de IP/CIDR o `loopback`/`linklocal`/`uniquelocal`. **`true` se rechaza** |
| `TURNSTILE_EXPECTED_ACTION` | Acción esperada en el token | `login` (la que fija el widget) |
| `RATE_LIMIT_GENERAL_MAX` | Solicitudes por minuto y por IP | `300` |
| `RATE_LIMIT_LOGIN_MAX` | Límite de intentos de login por IP | `100` |
| `RATE_LIMIT_LOGIN_FALLOS_MAX` | Límite de logins fallidos por IP | `30` |

> Reglas adicionales: en `development`/`test`, si no existe ADMIN y faltan `ADMIN_USER`/`ADMIN_PASSWORD`, la app arranca con una advertencia pero **no podrás iniciar sesión**. En producción, si no se puede dejar un ADMIN creado, el arranque falla.

**Generar un `JWT_SECRET` aleatorio:**

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 6.2 Frontend — `Frontend/.env`

| Variable | Para qué sirve | ¿Obligatoria? | Público / secreto | Qué debes poner |
|---|---|---|---|---|
| `VITE_API_URL` | URL base de la API **incluyendo `/api`** | En desarrollo es opcional (cae a `http://localhost:3000/api`). En una compilación de producción **no hay valor por defecto**: si falta, las peticiones fallan con un mensaje claro | **Público** (queda dentro del JS) | `http://localhost:3000/api` en local; `https://TU-BACKEND/api` en producción |
| `VITE_TURNSTILE_SITE_KEY` | **Site Key** pública del widget Turnstile | **Sí**. Sin ella el formulario de login muestra «falta VITE_TURNSTILE_SITE_KEY» y no se puede iniciar sesión | **Público** | La Site Key de tu widget |

> **Importante:** las variables `VITE_*` se leen **al compilar**. Si las cambias, debes recompilar (`npm run build`) o reconstruir la imagen Docker. No guardes ningún secreto en variables `VITE_*`: terminan visibles en el navegador.

### 6.3 Site Key vs. Secret Key de Cloudflare Turnstile

| | **Site Key** | **Secret Key** |
|---|---|---|
| Dónde va | `Frontend` → `VITE_TURNSTILE_SITE_KEY` | `Backend` → `TURNSTILE_SECRET_KEY` |
| Visibilidad | Pública (el navegador la usa para dibujar el widget) | **Privada**: solo en el servidor |
| Función | Genera el desafío y un token en el navegador | Permite al backend validar ese token contra Cloudflare |

Para crearlas: en el panel de Cloudflare → *Turnstile* → *Add widget*, y registra los hostnames donde se usará (tu dominio del frontend y, para pruebas, el de desarrollo). Cada token solo vale una vez y el backend aplica una política *fail closed*: si Cloudflare no responde o el token es inválido, **el login se deniega**. No existe modo simulado.

---

## 7. Configuración de PostgreSQL y migraciones

### 7.1 Obtener una base de datos

Necesitas una base PostgreSQL vacía y un usuario con permiso para crear tablas. Opciones:

- **En la nube (ejemplo: Neon):** crea un proyecto y copia la cadena de conexión (incluye `sslmode=require`). Cada persona debe usar su propia cuenta.
- **Local con Docker (ejemplo para desarrollo, no forma parte de `docker-compose.yml`):**

  ```bash
  docker run --name pg-test-fisicos -e POSTGRES_USER=test_user -e POSTGRES_PASSWORD=cambia_esta_clave -e POSTGRES_DB=test_fisicos -p 5432:5432 -d postgres:16
  ```

- **PostgreSQL instalado en tu sistema:** crea la base con `createdb` o `psql`.

### 7.2 Configurar `DATABASE_URL`

```env
# Local, sin TLS (solo con NODE_ENV=development y host local)
DATABASE_URL=postgresql://test_user:cambia_esta_clave@localhost:5432/test_fisicos

# Nube / producción (TLS)
DATABASE_URL=postgresql://USUARIO:PASSWORD@HOST/NOMBRE_BD?sslmode=require
```

Si la contraseña tiene caracteres especiales (`@`, `:`, `/`, `#`…), deben ir codificados en formato URL; el backend decodifica usuario y contraseña.

### 7.3 Reglas de TLS/SSL

Implementadas en `src/config/database.config.ts`:

- La verificación del certificado está **siempre activa** (`rejectUnauthorized: true`); no hay opción para desactivarla.
- Sin TLS solo se permite **fuera de producción y hacia hosts locales** (`localhost`, `127.0.0.1`, `::1`) y cuando no pides TLS.
- En **producción**, `sslmode=disable` o `DB_SSL=false` hacen que el arranque falle.
- Si tu servidor usa una CA propia, pásala en `DB_SSL_CA`.

### 7.4 Migraciones

`synchronize` está **desactivado**: el esquema solo cambia mediante migraciones. Las migraciones **vigentes** son las de TypeORM en `Backend/src/database/migrations/`:

| Migración | Qué hace |
|---|---|
| `1796428800000-BaselineEsquema` | Crea las tablas (`roles`, `profesores`, `cursos`, `estudiantes`, `tipos_test`, `sala_test`, `participaciones_test`, `insignias_estudiante`, `logs_acceso`, `solicitudes_recuperacion`). Es **idempotente y no destructiva**: en una base nueva crea todo; en una base existente solo añade lo que falte |
| `1796428860000-AuditoriaLogsAcceso` | Amplía `logs_acceso` (`usuario`, `rol`, `objetivo`), quita la clave foránea hacia `profesores`, pasa `fechaHora` a `timestamptz` y crea índices |

> **Archivos SQL históricos:** `Backend/migrations/001_…sql` y `002_…sql` **no hay que ejecutarlos**. Según `Backend/migrations/README.md`, su contenido ya está incluido en la migración base.

Comandos (se ejecutan en `Backend/`, **después de compilar**, porque usan `dist/`):

```bash
npm run build              # genera dist/
npm run migration:show     # indica si la BD está al día o hay migraciones pendientes
npm run migration:run      # aplica las migraciones pendientes
npm run migration:revert   # revierte la última migración
```

El script lee `Backend/.env` automáticamente (o las variables del entorno si no hay archivo) y usa `DATABASE_URL_UNPOOLED` si existe.

También puedes poner `RUN_MIGRATIONS=true` para que el backend migre al arrancar, pero migrar con el comando explícito es más fácil de depurar.

### 7.5 ¿Qué pasa si faltan variables?

- Sin `DATABASE_URL` (y sin `DB_HOST/DB_USER/DB_NAME`) el servidor no arranca: *«Define DATABASE_URL o bien DB_HOST, DB_USER, DB_PASSWORD y DB_NAME»*. En producción *«DATABASE_URL es obligatoria en producción»*.
- Sin `JWT_SECRET` no arranca.
- Si las tablas no existen (no corriste migraciones), el arranque falla al sembrar roles y tipos de test.

### 7.6 Datos que la aplicación crea sola

Al arrancar (con las tablas ya creadas), el backend **siembra** los roles `ADMIN`, `PROFESOR`, `ESTUDIANTE`, los tipos de test *Test de Rockport* y *Test de Cooper*, y el **administrador inicial** si aún no existe ninguno.

---

## 8. Instalación y ejecución local

Necesitas **dos terminales**: una para el Backend y otra para el Frontend.

### Paso 1 — Clonar *(cualquier terminal)*

```bash
git clone https://github.com/thunderJ94/Test_Fisicos.git
cd Test_Fisicos
```

### Paso 2 — Crear el widget de Turnstile

Crea un widget en Cloudflare y apunta la **Site Key** y la **Secret Key** (ver [6.3](#63-site-key-vs-secret-key-de-cloudflare-turnstile)).

### Paso 3 — Preparar PostgreSQL

Sigue la [sección 7.1](#71-obtener-una-base-de-datos) y ten a mano tu `DATABASE_URL`.

### Paso 4 — Configurar variables de entorno *(raíz del repo)*

```bash
cp Backend/.env.example Backend/.env
cp Frontend/.env.example Frontend/.env
```

Edita **`Backend/.env`** (ejemplo para desarrollo local; sustituye los valores):

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://test_user:cambia_esta_clave@localhost:5432/test_fisicos
RUN_MIGRATIONS=false
JWT_SECRET=<salida del comando de generación de la sección 6.1>
JWT_EXPIRES_IN=1h
FRONTEND_URL=http://localhost:5173
ADMIN_USER=admin
ADMIN_PASSWORD=<una contraseña propia, fuerte>
ADMIN_NOMBRE=Administrador
TURNSTILE_SECRET_KEY=<Secret Key de Cloudflare>
TURNSTILE_EXPECTED_HOSTNAME=localhost
ENABLE_API_DOCS=true
```

Edita **`Frontend/.env`**:

```env
VITE_API_URL=http://localhost:3000/api
VITE_TURNSTILE_SITE_KEY=<Site Key de Cloudflare>
```

> En `development`, CORS ya admite `http://localhost:5173` y `http://localhost:4173` automáticamente.

### Paso 5 — Instalar y compilar el Backend *(Terminal 1, carpeta `Backend/`)*

```bash
cd Backend
npm ci            # instala exactamente lo del package-lock.json
npm run build     # compila a dist/
```

### Paso 6 — Ejecutar las migraciones *(Terminal 1, carpeta `Backend/`)*

```bash
npm run migration:run
npm run migration:show     # debería indicar "Base de datos al día."
```

### Paso 7 — Iniciar el Backend *(Terminal 1, carpeta `Backend/`)*

```bash
npm run start:dev          # modo desarrollo con recarga
# o, para ejecutar lo compilado: npm run start:prod
```

Al iniciar verás un mensaje como *«Servidor escuchando en 0.0.0.0:3000 (prefijo /api …)»*.

Verifica que responde:

```bash
curl http://localhost:3000/api/health
# {"status":"ok","database":"up","timestamp":"..."}
```

### Paso 8 — Instalar el Frontend *(Terminal 2, carpeta `Frontend/`)*

```bash
cd Frontend
npm ci
```

### Paso 9 — Iniciar el Frontend *(Terminal 2, carpeta `Frontend/`)*

```bash
npm run dev
```

### Paso 10 — Abrir la aplicación

Abre <http://localhost:5173>, resuelve la verificación de Turnstile e inicia sesión con `ADMIN_USER` / `ADMIN_PASSWORD`. Desde el panel de administrador crea una cuenta de profesor (el servidor genera una **contraseña temporal** que se muestra una sola vez y debe cambiarse en el primer ingreso).

---

## 9. Ejecución con Docker Compose

### 9.1 Conceptos básicos

- **Docker:** herramienta que empaqueta una aplicación con todo lo que necesita para ejecutarse igual en cualquier equipo.
- **Imagen:** la «plantilla» de solo lectura construida a partir de un `Dockerfile`.
- **Contenedor:** una imagen en ejecución.
- **Docker Compose:** define y arranca varios contenedores juntos desde `docker-compose.yml`.

### 9.2 Qué hace cada archivo

| Archivo | Función |
|---|---|
| `Backend/Dockerfile` | Dos etapas: compila con `npm run build` y luego crea una imagen ligera con solo dependencias de producción y `dist/`. Inicia con `node dist/main.js` y expone el puerto 3000 |
| `Frontend/Dockerfile` | Compila la SPA con Vite (recibe `VITE_API_URL` y `VITE_TURNSTILE_SITE_KEY` como argumentos de construcción) y copia `dist/` a una imagen `nginx:alpine` que escucha en el puerto 80 |
| `Frontend/nginx.conf` | Reenvía cualquier ruta a `index.html` (SPA) y cachea estáticos 30 días |
| `docker-compose.yml` | Orquesta los dos servicios |

### 9.3 Servicios y puertos

| Servicio | Contenedor | Puerto en el contenedor | **Puerto en tu computadora** | URL |
|---|---|---|---|---|
| `backend` | `test-fisicos-backend` | 3000 | **3000** | <http://localhost:3000/api> |
| `frontend` | `test-fisicos-frontend` | 80 | **8080** | <http://localhost:8080> |

El formato `"8080:80"` es `puerto-en-tu-PC:puerto-en-el-contenedor`. **El frontend se abre en el 8080, no en el 80.**

### 9.4 Cómo se comunican Frontend y Backend

Nginx **solo sirve archivos estáticos**; no reenvía peticiones al backend. Es el **navegador** quien llama a la API, usando la URL que se incrustó al compilar (`VITE_API_URL`, por defecto `http://localhost:3000/api`). Por eso esa URL debe ser alcanzable **desde el navegador**, no desde dentro de la red de Docker. `depends_on` solo ordena el arranque; no espera a que el backend esté listo.

### 9.5 Archivos `.env` que necesita Compose

| Archivo | Quién lo lee | Para qué |
|---|---|---|
| `Backend/.env` | El servicio `backend` (`env_file`). **Es obligatorio**: sin él, Compose falla | Configuración de la API (sección 6.1) |
| `.env` **en la raíz** (opcional) | Compose, para sustituir `${VITE_API_URL}` y `${VITE_TURNSTILE_SITE_KEY}` | Argumentos de construcción del frontend |
| `Frontend/.env` | **No se usa en Docker**: `Frontend/.dockerignore` lo excluye de la imagen | Solo para `npm run dev` / `npm run build` locales |

Crea el `.env` de la raíz (está ignorado por Git):

```env
VITE_API_URL=http://localhost:3000/api
VITE_TURNSTILE_SITE_KEY=<Site Key de Cloudflare>
```

Si no lo creas, `VITE_API_URL` toma `http://localhost:3000/api` y `VITE_TURNSTILE_SITE_KEY` queda vacía (no podrás iniciar sesión).

### 9.6 Configuración del Backend para Docker

`docker-compose.yml` **no incluye PostgreSQL**, así que `DATABASE_URL` debe apuntar a una base alcanzable desde el contenedor. La opción más directa es una base en la nube (p. ej. Neon). Con el `Backend/.env.example` (que trae `NODE_ENV=production`) ten en cuenta:

- `FRONTEND_URL=http://localhost:8080` — en producción CORS exige `https`, pero **`http://localhost` se acepta explícitamente**.
- `TURNSTILE_EXPECTED_HOSTNAME=localhost` (o déjalo vacío).
- `JWT_SECRET` ≥ 32 caracteres, `TURNSTILE_SECRET_KEY` real y `ADMIN_*` con contraseña fuerte, o el contenedor se detendrá al arrancar.
- Comprueba en Cloudflare que tu widget admita el hostname `localhost`.

> Usar una PostgreSQL local con este compose exigiría cambiar `NODE_ENV` a `development` con `DB_SSL=false` y resolver la red hacia el host; no es un escenario cubierto por los archivos del repositorio.

### 9.7 Comandos *(desde la raíz del repositorio)*

```bash
# Migrar la base (una vez, y tras cada actualización con migraciones nuevas)
docker compose run --rm backend npm run migration:run

# Construir e iniciar en segundo plano
docker compose up -d --build

# Estado de los servicios
docker compose ps

# Logs (todos / uno solo, en vivo)
docker compose logs
docker compose logs -f backend

# Detener (conserva los contenedores) / detener y eliminarlos
docker compose stop
docker compose down

# Volver a iniciar
docker compose start        # si solo estaban detenidos
docker compose up -d        # si se eliminaron con "down"

# Reconstruir imágenes tras cambiar código, o variables VITE_*
docker compose build --no-cache
docker compose up -d --build
```

Prueba: <http://localhost:3000/api/health> y <http://localhost:8080>.

---

## 10. Despliegue en producción

Cada persona debe crear **sus propias cuentas, servicios, dominios y credenciales**. Vercel, Render y Neon son ejemplos. El repositorio contiene configuración para Vercel (`Frontend/vercel.json`) y menciones a Render/Neon en comentarios, pero **no incluye evidencia de que se haya probado un despliegue concreto**; verifica cada paso en la documentación actual de tu proveedor.

**Orden recomendado:** 1) base de datos → 2) backend → 3) frontend → 4) volver a ajustar `FRONTEND_URL` y `TURNSTILE_EXPECTED_HOSTNAME` con el dominio definitivo del frontend.

### 10.1 Base de datos (ej. Neon)

1. Crea el proyecto y la base; copia la cadena con `sslmode=require`.
2. Úsala en `DATABASE_URL` del backend. Si tu proveedor ofrece conexión **directa** (sin pooler), colócala en `DATABASE_URL_UNPOOLED` para que las migraciones la usen.
3. El TLS es obligatorio en producción y el certificado siempre se verifica; si usas una CA propia, define `DB_SSL_CA`.
4. Aplica las migraciones (ver 10.3).

### 10.2 Frontend (ej. Vercel)

`Frontend/vercel.json` ya define:

| Ajuste | Valor |
|---|---|
| Framework | `vite` |
| Instalación | `npm ci` |
| Comando de compilación | `npm run build` (`tsc -b && vite build`) |
| Directorio de salida | `dist` |
| Rutas SPA | *rewrite* de `/(.*)` a `/index.html` |
| Caché | `/assets/*` con `immutable` y 1 año |
| Cabeceras de seguridad | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` y una CSP |

Pasos:

1. Importa el repositorio y fija **Root Directory = `Frontend`**.
2. Define en el panel del proveedor (antes de compilar): `VITE_API_URL=https://TU-BACKEND/api` y `VITE_TURNSTILE_SITE_KEY=<Site Key>`.
3. Despliega. Cualquier cambio en `VITE_*` requiere un nuevo despliegue.
4. En Cloudflare, añade el dominio del frontend a los hostnames del widget.

> ℹ️ **CSP:** la política de `vercel.json` está en modo `Content-Security-Policy-Report-Only` (informa, no bloquea) y su `connect-src` solo permite `'self'`, `https://*.onrender.com` y `https://challenges.cloudflare.com`. Si tu backend **no** está en `*.onrender.com`, añade su dominio a `connect-src` antes de pasar la política a modo obligatorio.

### 10.3 Backend (ej. Render)

| Ajuste | Valor |
|---|---|
| Directorio raíz | `Backend` |
| Versión de Node | ≥ 22.12.0 |
| Build | `npm ci && npm run build` |
| Inicio | `npm run start:prod` (ejecuta `node dist/main.js`) |
| Puerto | Lo toma de la variable `PORT` (las plataformas suelen inyectarla); escucha en `0.0.0.0` |
| Health check | `/api/health` (público y exento del límite de solicitudes) |

**Variables de entorno** (en el panel del proveedor, no en archivos): `NODE_ENV=production`, `DATABASE_URL`, opcional `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `ADMIN_USER`, `ADMIN_PASSWORD`, `ADMIN_NOMBRE`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_EXPECTED_HOSTNAME`, y, si hace falta, `ENABLE_API_DOCS`, `DOCS_USER`, `DOCS_PASSWORD`.

- **CORS:** `FRONTEND_URL` (más `CORS_ORIGINS` si hay otros dominios) debe coincidir **exactamente** con el origen del frontend (esquema + host, sin barra final ni ruta).
- **Proxy:** en producción, `TRUST_PROXY` vacío equivale a **1 salto** (pensado para el balanceador de Render). Si tu plataforma tiene otra cantidad de proxies, ajusta `TRUST_PROXY`. Nunca uses `true`: el backend lo rechaza.
- **Migraciones:** aplícalas antes del primer arranque con una de estas vías:
  - Desde tu equipo, con `Backend/.env` apuntando a la base de producción: `npm run build && npm run migration:run` (protege esas credenciales y no las dejes en el repositorio).
  - Con `RUN_MIGRATIONS=true` en el servicio, para migrar al arrancar.
  - Con un comando previo al despliegue de tu proveedor, si lo ofrece: `npm run migration:run`.

> El `package.json` del backend tiene además un script `deploy` (`nest deploy`, con `@nestjs/mau` como devDependency). No forma parte del procedimiento documentado aquí ni se ha verificado.

> **Escalado:** el limitador de solicitudes guarda sus contadores **en memoria del proceso**. Con una sola instancia es exacto; con varias, cada una cuenta por separado. El bloqueo de cuentas por intentos fallidos sí vive en PostgreSQL y se comparte.

### 10.4 Lista de comprobación posterior

- `GET https://TU-BACKEND/api/health` responde `{"status":"ok","database":"up",…}`.
- El frontend carga y el widget de Turnstile aparece en el login.
- Puedes iniciar sesión con el ADMIN y no ves errores de CORS en la consola del navegador.
- `/docs` y `/reference` están desactivadas (o piden usuario y contraseña).

---

## 11. Seguridad

### 11.1 Medidas implementadas en el código

| Medida | Detalle |
|---|---|
| **Autenticación JWT** | Algoritmo HS256 fijado explícitamente; vigencia `JWT_EXPIRES_IN` (1 h por defecto). En cada solicitud se verifica además en BD que la cuenta exista y esté activa, que el rol coincida y que la **versión de token** (`tokenVersion`) sea la actual: cambiar o restablecer la contraseña invalida los tokens anteriores |
| **Contraseñas** | Hash **bcrypt** con 10 rondas (máx. 72 caracteres, límite de bcrypt). Política: ≥ 8 caracteres con minúscula, mayúscula y número, nivel mínimo *intermedio*, sin contraseñas comunes ni datos personales. Las contraseñas temporales se generan con CSPRNG (14 caracteres), se muestran **una sola vez** y obligan a cambiarlas |
| **Bloqueo de cuentas** | 3 intentos fallidos → bloqueo de 15 minutos (almacenado en PostgreSQL). Se compara contra un hash ficticio cuando el usuario no existe, para no revelar su existencia por tiempos |
| **Roles y permisos** | Guards globales (`RateLimitGuard` → `JwtAuthGuard` → `RolesGuard`). **Denegar por defecto**: un endpoint sin `@Roles()` ni `@Public()` devuelve 403. Además, `AccessService` restringe a cada PROFESOR a **sus propios** cursos, estudiantes, salas y participaciones |
| **Validación de datos** | `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform`: rechaza campos no declarados en los DTO |
| **Cloudflare Turnstile** | Verificación en servidor antes de consultar credenciales; falla cerrada; valida hostname (si se configura) y acción `login`; tiempo máximo de 5 s |
| **CORS** | Lista blanca de orígenes exactos (`FRONTEND_URL`, `CORS_ORIGINS`); sin comodines; `https` obligatorio en producción (salvo `localhost`); métodos `GET/POST/PATCH/PUT/DELETE/OPTIONS`; cabeceras permitidas `Authorization` y `Content-Type` |
| **Cabeceras HTTP** | Conjunto equivalente a Helmet implementado en `security-headers.ts`: CSP estricta para la API, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, HSTS en producción, y se oculta `X-Powered-By` |
| **Limitación de solicitudes** | Límite general por IP (300/min por defecto) más límites específicos en login, cambio de contraseña, consulta de logs y restablecimientos |
| **Documentación protegida** | En producción, `/docs` y `/reference` exigen Basic Auth con comparación en tiempo constante; desactivadas por defecto en producción |
| **Manejo de secretos** | Los mensajes de error de validación no incluyen valores; en producción se rechazan los valores de ejemplo (`CAMBIAR…`, `TU_…`, `REPLACE…`, etc.) para `JWT_SECRET`, `TURNSTILE_SECRET_KEY` y la contraseña del ADMIN; `.gitignore` y `.dockerignore` excluyen los `.env` |
| **TLS con PostgreSQL** | Certificado siempre verificado; TLS obligatorio en producción |
| **Proxy de confianza** | `TRUST_PROXY` configurable; `true` rechazado; la IP real se toma de `req.ip` (Express cuenta los saltos desde la derecha de `X-Forwarded-For`) |
| **Auditoría** | `logs_acceso` registra ingresos, salidas, fallos, bloqueos, cambios y restablecimientos de contraseña. El ingreso se guarda **antes** de entregar el JWT; si falla el registro, no se entrega token |
| **Administrador inicial** | Creación protegida con un bloqueo consultivo de PostgreSQL para evitar dos ADMIN si arrancan varias instancias |

### 11.2 Recomendaciones adicionales (no implementadas)

- El frontend guarda el JWT en `localStorage` (`utils/storage.ts`). Es práctico pero queda expuesto ante una vulnerabilidad XSS; mantén dependencias al día y valora pasar la CSP del frontend de *Report-Only* a modo obligatorio.
- Si escalas a varias instancias, mueve los contadores del limitador a un almacén compartido (el propio código lo señala como limitación).
- Rota `JWT_SECRET`, las claves de Turnstile y las credenciales de la base si sospechas una filtración (rotar `JWT_SECRET` cierra todas las sesiones).
- Activa copias de seguridad en tu proveedor de PostgreSQL.
- Cambia la contraseña del ADMIN tras la primera puesta en marcha y no reutilices contraseñas.

### 11.3 ⚠️ Advertencias para quien publique en GitHub

**Nunca** subas a un repositorio: archivos `.env`, `DATABASE_URL` con contraseña, `JWT_SECRET`, `ADMIN_PASSWORD`, `TURNSTILE_SECRET_KEY` ni `DOCS_PASSWORD`. Si una credencial llegó a publicarse, **cámbiala de inmediato**: borrar el archivo del último commit no la elimina del historial. Antes de cada `git push`, revisa `git status` y `git diff --staged`.

---

## 12. Documentación de la API (Swagger y Scalar)

Se activa en `src/main.ts` y es **opcional**.

| Aspecto | Detalle |
|---|---|
| Variable | `ENABLE_API_DOCS` (`true`/`false`) |
| Por defecto | **Activada** fuera de producción; **desactivada** en producción |
| Rutas | Swagger UI: `/docs` · Scalar: `/reference` (**sin** el prefijo `/api`) |
| Acceso local | <http://localhost:3000/docs> y <http://localhost:3000/reference> (con `ENABLE_API_DOCS` activa o `NODE_ENV=development`) |
| En producción | Con `ENABLE_API_DOCS=true` son obligatorios `DOCS_PASSWORD` (y opcionalmente `DOCS_USER`, por defecto `docs`); el navegador pedirá usuario y contraseña (Basic Auth) |
| Autenticación en pruebas | Pulsa *Authorize* e introduce el JWT obtenido en `POST /api/auth/login` (esquema Bearer) |

### Endpoints reales (de los controladores)

Todos llevan el prefijo `/api`. «Todos» = ADMIN, PROFESOR y ESTUDIANTE. Todo lo que no es *público* exige `Authorization: Bearer <token>`.

| Módulo | Endpoints | Roles |
|---|---|---|
| Auth | `POST /auth/login` | Público (exige `turnstileToken`) |
| | `POST /auth/cambiar-password`, `POST /auth/logout`, `GET /auth/me` | Todos |
| | `POST /auth/cuenta-estudiante`, `GET /auth/cuenta-estudiante/:estudianteId`, `PATCH /auth/cuenta-estudiante/:estudianteId/password`, `GET /auth/cuentas-estudiantes/curso/:cursoId` | ADMIN, PROFESOR |
| | `GET /auth/logs-acceso` | ADMIN |
| Recuperación | `POST /recuperacion/profesores/:id/restablecer` | ADMIN |
| Profesores | `POST /profesores`, `GET /profesores`, `GET/PATCH/DELETE /profesores/:id`, `PATCH /profesores/:id/desbloquear` | ADMIN |
| Roles | `GET /rol` | ADMIN |
| Cursos | `POST /cursos` | PROFESOR |
| | `GET /cursos`, `GET /cursos/profesor/:profesorId`, `GET/PATCH/DELETE /cursos/:id` | ADMIN, PROFESOR |
| Estudiantes | `POST /estudiantes`, `GET /estudiantes/curso/:cursoId`, `GET/PATCH/DELETE /estudiantes/:id` | ADMIN, PROFESOR |
| Tipos de test | `GET /tipo-test`, `GET /tipo-test/:id` | ADMIN, PROFESOR |
| Salas de test | `POST /sala-test`, `GET /sala-test/curso/:cursoId`, `GET/PATCH /sala-test/:id`, `PATCH /sala-test/:id/cerrar` | ADMIN, PROFESOR |
| Participaciones | `POST /participaciones-test`, `GET /participaciones-test/sala/:salaId`, `GET/PATCH/DELETE /participaciones-test/:id` | ADMIN, PROFESOR |
| Estadísticas | `GET /estadisticas/generales` | ADMIN |
| | `GET /estadisticas/curso/:salaId`, `GET /estadisticas/curso/:salaId/pdf` | ADMIN, PROFESOR |
| Insignias | `GET /insignias/catalogo` | Todos |
| | `GET /insignias/estudiante/:id` | ADMIN, PROFESOR |
| Consultas | `GET /consultas/mis-calificaciones`, `GET /consultas/mi-reporte-pdf` | ESTUDIANTE |
| Salud | `GET /health`, `GET /health/live` | Público |

Los DTO y respuestas detalladas están en Swagger/Scalar.

---

## 13. Módulos y funcionalidades

Solo se describe lo que está implementado.

| Módulo | Qué hace |
|---|---|
| **Autenticación y cuentas** (`auth`) | Login, logout, `me`, cambio de contraseña, cuentas de estudiantes, bloqueo por intentos, Turnstile, limitador, auditoría |
| **Profesores** (`profesores`) | Alta por el ADMIN **solo con nombre de usuario** (contraseña temporal generada por el servidor), edición, activar/desactivar, desbloqueo y baja lógica |
| **Estudiantes** (`estudiantes`) | Datos personales y físicos (fecha de nacimiento, género, peso, estatura), observaciones médicas, alergias y restricciones físicas; baja lógica |
| **Roles** (`rol`) | Tres roles sembrados automáticamente: ADMIN, PROFESOR, ESTUDIANTE |
| **Cursos** (`cursos`) | Nombre y gestión por profesor; baja lógica (el historial se conserva) |
| **Salas de test** (`sala-test`) | Relacionan un curso con un tipo de test; se pueden cerrar (una sala cerrada no admite registros nuevos y deja de aparecer en listados) |
| **Participaciones** (`participaciones-test`) | Registro, consulta, edición y eliminación de resultados; recalcula VO₂ máx y valoración al editar; evalúa insignias |
| **Tipos de test** (`tipo-test`) | Catálogo sembrado: *Test de Rockport* y *Test de Cooper* |
| **Cálculos físicos** (`calculos`) | Servicio interno (**sin endpoints HTTP**). Rockport: `VO₂ = 132.853 − 0.0769·peso(lb) − 0.3877·edad + 6.315·(1 si género M) − 3.2649·tiempo(min) − 0.1565·FC final`. Cooper: `VO₂ = (distancia(m) − 504.9) / 44.9`. Valoración Rockport por VO₂ (>50 Excelente, >42 Bueno, >35 Regular, resto «Necesita Mejorar»); Cooper por distancia y género |
| **Restricciones médicas** | Cooper con condición cardíaca/neurológica registrada → **bloqueo**; Cooper con otra restricción → **advertencia** (requiere `confirmarRiesgo`); Rockport con condición grave → advertencia |
| **Estadísticas** (`estadisticas`) | Resumen por sala (evaluados, promedio de VO₂, distribución de valoraciones), estadísticas generales solo para ADMIN (solo cursos activos) y reporte PDF por sala |
| **Consultas** (`consultas`) | Vista del estudiante: ficha, resumen, resultados y reporte PDF personal |
| **Insignias** (`insignias`) | *Primer Paso* (1ª prueba), *Constancia* (3 pruebas), *Resistencia de Acero* (VO₂ ≥ umbral: 45 varones / 38 mujeres), *Atleta Excelente* (valoración «Excelente») y *Superación* (mejora ≥ 5 % sobre el mejor VO₂ previo) |
| **Auditoría y logs de acceso** | Tabla `logs_acceso` con eventos `INGRESO`, `SALIDA`, `INTENTO_FALLIDO`, `CUENTA_BLOQUEADA`, `PASSWORD_CAMBIADA`, `PASSWORD_RESTABLECIDA_ADMIN`, `CUENTA_ESTUDIANTE_CREADA`, etc.; consulta paginada en `GET /api/auth/logs-acceso` (ADMIN) y pantalla «Logs de acceso» |
| **Recuperación de contraseñas** | El ADMIN restablece la contraseña de un profesor (temporal, cambio obligatorio); el profesor o el ADMIN restablecen la de un estudiante. **No hay «olvidé mi contraseña» autoservicio**: existe la lógica `solicitar` en el servicio y la tabla `solicitudes_recuperacion`, pero ningún controlador expone un endpoint público para ello |

Pantallas del frontend por rol: ADMIN (`/admin`, `/admin/profesores`, `/admin/logs`, `/cursos`, `/estudiantes`, `/estadisticas`), PROFESOR (`/dashboard`, `/cursos`, `/estudiantes`, `/tests`, `/tests/cooper/:salaId`, `/estadisticas`), ESTUDIANTE (`/consultas`). La seguridad real la aplica el backend; las rutas del frontend son solo experiencia de usuario.

---

## 14. Pruebas y calidad del código

### Backend *(carpeta `Backend/`)*

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas unitarias con Vitest (`vitest run`, archivos `*.spec.ts`). Hay 16: configuración (env, CORS, proxy, BD), Turnstile, rate limit, cabeceras, migraciones, política de contraseñas, auditoría, guards, etc. |
| `npm run test:watch` | Vitest en modo interactivo |
| `npm run test:cov` | Pruebas con informe de cobertura (`@vitest/coverage-v8`) |
| `npm run test:e2e` | Pruebas `*.e2e-spec.ts`. Solo existe `test/app.e2e-spec.ts`, una plantilla que levanta `AppModule` completo (requiere variables de entorno y base de datos) y espera `GET /` → 200 «Hello World!»; con los guards globales actuales ese endpoint no es público, por lo que **es probable que esa prueba esté desactualizada** |
| `npm run lint` | `oxlint --type-aware src/ test/`: análisis estático con reglas de tipos (`no-floating-promises` como error) |
| `npm run format` | Prettier: **reescribe** `src/**/*.ts` y `test/**/*.ts` |
| `npm run build` | Compila TypeScript a `dist/` (con el plugin de Swagger de Nest) |

### Frontend *(carpeta `Frontend/`)*

| Comando | Qué hace |
|---|---|
| `npm run typecheck` | `tsc -p tsconfig.app.json --noEmit`: comprueba tipos sin generar archivos |
| `npm run build` | `tsc -b && vite build`: verifica tipos y genera `dist/` |
| `npm run preview` | Sirve la compilación de `dist/` localmente (puerto 4173 por defecto de Vite) |

El frontend **no define pruebas ni lint**.

---

## 15. Solución de problemas frecuentes

| Problema | Causa probable | Solución |
|---|---|---|
| **El backend no arranca y lista errores de «Configuración de entorno inválida»** | Falta o es inválida una variable (típico: `NODE_ENV=production` del ejemplo con valores de ejemplo) | Lee la lista de errores: indican la variable exacta. Para local, usa `NODE_ENV=development`; en producción corrige cada variable |
| **Error de conexión con PostgreSQL** (`ECONNREFUSED`, timeout, `password authentication failed`) | Base apagada, host/puerto/credenciales incorrectos | Verifica la cadena con `psql "<DATABASE_URL>"`; confirma que el servicio está activo y que tu IP/red tiene acceso |
| **Error de TLS/certificado hacia PostgreSQL** | El servidor exige TLS o la CA no es reconocida | Añade `?sslmode=require`; si la CA es propia, define `DB_SSL_CA`. No existe (ni conviene) un modo que ignore la verificación |
| **«En producción la conexión a PostgreSQL debe usar TLS»** | `sslmode=disable` o `DB_SSL=false` con `NODE_ENV=production` | Quita esas opciones o, solo en local, usa `NODE_ENV=development` |
| **Error al ejecutar migraciones** | No se compiló (`dist/` no existe), base inalcanzable o variables ausentes | Ejecuta `npm run build` antes; revisa `DATABASE_URL`; usa `npm run migration:show` para diagnosticar |
| **El arranque falla al sembrar roles o tipos de test** | Las tablas aún no existen | Ejecuta `npm run migration:run` y reinicia |
| **«No existe ninguna cuenta ADMIN…»** | No hay ADMIN y faltan o son inválidos `ADMIN_USER`/`ADMIN_PASSWORD` | Define ambas con una contraseña que cumpla la política y reinicia |
| **Error de CORS en el navegador** | `FRONTEND_URL`/`CORS_ORIGINS` no coincide exactamente con el origen del frontend (esquema, host, puerto) | Pon el origen exacto, sin barra final ni comodines, y reinicia el backend. Ejemplo local con Docker: `http://localhost:8080` |
| **«No se pudo conectar con el servidor»** | Backend apagado o `VITE_API_URL` incorrecta | Prueba `GET /api/health`; recuerda que `VITE_API_URL` incluye `/api` y que cambiarla exige recompilar |
| **«La aplicación no tiene configurada la URL de la API»** | Compilación de producción sin `VITE_API_URL` | Defínela y recompila / redespliega |
| **Turnstile: «falta VITE_TURNSTILE_SITE_KEY»** | La Site Key no estaba al compilar | Defínela en `Frontend/.env` (o en el panel del proveedor / `.env` raíz para Docker) y recompila |
| **Turnstile: «No se pudo verificar que eres una persona»** | Token expirado o reutilizado, hostname distinto al de `TURNSTILE_EXPECTED_HOSTNAME`, o widget sin ese hostname en Cloudflare | Pulsa ↻ para renovar el desafío; alinea el hostname del frontend con `TURNSTILE_EXPECTED_HOSTNAME` y con los hostnames del widget |
| **Turnstile: «El servicio de verificación no está disponible» (503)** | `TURNSTILE_SECRET_KEY` ausente o incorrecta, o Cloudflare inalcanzable desde el servidor | Revisa la Secret Key (no la Site Key) y la salida a Internet del backend; mira los logs |
| **Puerto ocupado** (`EADDRINUSE`, *port is already allocated*) | Otro proceso usa 3000, 5173 u 8080 | Cierra ese proceso, o cambia `PORT` (backend) / el puerto publicado en `docker-compose.yml` (recuerda actualizar `VITE_API_URL` y `FRONTEND_URL`) |
| **Compose falla con «env file … Backend/.env not found»** | No creaste `Backend/.env` | `cp Backend/.env.example Backend/.env` y complétalo |
| **El contenedor del backend se reinicia en bucle** | Configuración inválida o BD inalcanzable | `docker compose logs -f backend`; corrige la variable indicada |
| **Cambié `VITE_*` y el frontend sigue igual** | Se incrustan al compilar | `docker compose up -d --build` (o recompila / redespliega) |
| **429 «Demasiadas solicitudes»** | Límite por IP superado | Espera unos minutos; no lo desactives. Ajusta `RATE_LIMIT_*` solo si es legítimo |
| **Cuenta bloqueada** | 3 contraseñas incorrectas | Espera 15 minutos o el ADMIN usa «desbloquear» (`PATCH /api/profesores/:id/desbloquear`) |
| **Error de compilación del Backend** | Versión de Node inferior a 22.12 o dependencias sin instalar | `node -v`; `npm ci`; vuelve a compilar |
| **Error de compilación del Frontend** | Node < 20.19 o errores de tipos | `node -v`; `npm ci`; `npm run typecheck` muestra los errores |
| **`/docs` devuelve 404 o 401** | Documentación desactivada, o Basic Auth en producción | Activa `ENABLE_API_DOCS=true` y usa `DOCS_USER`/`DOCS_PASSWORD` |

---

## 16. Estructura del proyecto

```text
Test_Fisicos/
├── README.md                 # Este archivo
├── docker-compose.yml        # Orquesta backend (3000) y frontend (8080 → 80)
├── .gitignore                # Excluye .env, node_modules, dist, coverage…
├── Backend/
│   ├── .env.example          # Plantilla de variables del backend
│   ├── Dockerfile            # Imagen multi-etapa (build → runtime)
│   ├── package.json          # Scripts y dependencias (Node >= 22.12)
│   ├── migrations/           # SQL históricos (NO ejecutar; ya están en la migración base)
│   ├── test/                 # Prueba E2E (plantilla)
│   └── src/
│       ├── main.ts           # Arranque: CORS, cabeceras, proxy, pipes, Swagger/Scalar
│       ├── app.module.ts     # Módulos, TypeORM (synchronize: false)
│       ├── auth/             # Login, JWT, roles, Turnstile, rate limit, auditoría, recuperación
│       ├── config/           # Validación de entorno, BD/TLS, CORS, proxy
│       ├── common/           # Acceso por datos, cabeceras, Basic Auth de docs, PDF, reglas
│       ├── database/         # data-source, script de migración y migraciones TypeORM
│       ├── profesores/ estudiantes/ cursos/ rol/ tipo-test/
│       ├── sala-test/ participaciones-test/ calculos/
│       ├── estadisticas/ consultas/ insignias/
│       └── health/           # /api/health
└── Frontend/
    ├── .env.example          # Plantilla de variables del frontend
    ├── Dockerfile            # Build con Vite + Nginx
    ├── nginx.conf            # SPA fallback y caché
    ├── vercel.json           # Configuración de Vercel
    ├── vite.config.ts
    ├── public/               # favicon.svg
    └── src/
        ├── pages/            # Pantallas (y pages/admin/)
        ├── components/       # UI, layout, auth (Turnstile), cursos, estudiantes, insignias
        ├── services/         # Axios (api.ts) y un servicio por módulo
        ├── context/          # AuthContext, ToastContext
        ├── hooks/ utils/ config/ types/
        └── App.tsx main.tsx  # Rutas protegidas por rol y punto de entrada
```

Más detalle en [`Backend/README.md`](Backend/README.md) y [`Frontend/README.md`](Frontend/README.md).

---

## 17. Licencia y contribuciones

### Licencia

El repositorio **no contiene un archivo `LICENSE`**. El `package.json` del backend declara `"license": "UNLICENSED"` y `"private": true`. Mientras no se añada una licencia, por defecto **todos los derechos quedan reservados** y no hay permiso explícito de reutilización. Si deseas que otras personas puedan usar o modificar el proyecto, añade una licencia (por ejemplo desde *Add file → Create new file → LICENSE* en GitHub).

### Cómo contribuir

El repositorio no incluye `CONTRIBUTING.md` ni flujos de integración continua. Un flujo habitual:

```bash
# 1. Haz un fork en GitHub y clona TU fork
git clone https://github.com/<tu-usuario>/Test_Fisicos.git
cd Test_Fisicos

# 2. Crea una rama descriptiva
git checkout -b feature/mi-mejora

# 3. Haz tus cambios y compruébalos
#    (Backend)  npm run lint && npm test && npm run build
#    (Frontend) npm run typecheck && npm run build

# 4. Confirma y sube
git add .
git commit -m "Describe brevemente el cambio"
git push origin feature/mi-mejora
```

Después, abre un **Pull Request** hacia la rama principal de <https://github.com/thunderJ94/Test_Fisicos> describiendo qué cambiaste y por qué. **Nunca incluyas archivos `.env` ni credenciales** en un commit.

---

## Estado de verificación

Este README se escribió leyendo el código y la configuración del repositorio. En el entorno de análisis **no hubo acceso a internet**, por lo que **no se ejecutaron** `npm ci`, la compilación, las pruebas, Docker ni ningún despliegue. Los comandos provienen de los `package.json`, Dockerfiles y `docker-compose.yml`. Los pasos para Vercel, Render y Neon son orientativos (el repo solo trae `vercel.json` y menciones en comentarios): contrástalos con la documentación vigente de cada proveedor. Si detectas una diferencia entre este documento y tu instalación, el código fuente prevalece.
