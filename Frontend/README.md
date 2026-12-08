# Test Físicos · Frontend

Panel del profesor para el **Sistema de Seguimiento de Test Físicos** (Rockport / Cooper).
React 19 + Vite + TypeScript + Tailwind CSS 4 + Recharts + Lucide + Axios + React Router.

## Puesta en marcha

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:3000/api · VITE_TURNSTILE_SITE_KEY=<Site Key pública de Cloudflare Turnstile>
npm install
npm run dev               # http://localhost:5173
npm run build             # build de producción (tsc + vite)
```

El backend NestJS debe estar corriendo (`npm run start:dev`, puerto 3000 por defecto). CORS ya está habilitado en `main.ts`.

## Estructura

```
src/
├─ services/      api.ts (Axios + interceptor JWT) y un servicio por módulo
├─ context/       AuthContext (sesión) y ToastContext (notificaciones)
├─ hooks/         useCursos, usePersistedState
├─ components/
│  ├─ layout/     Sidebar colapsable (escritorio) + drawer hamburguesa (móvil), AppLayout
│  ├─ ui/         Button, Field, Modal, ConfirmDialog, StatCard, Feedback, ChartTooltip
│  ├─ cursos/ estudiantes/
├─ pages/         Login, Dashboard, Cursos, Estudiantes, TomasTest, Estadisticas
├─ utils/         jwt, format, valoracion, storage
└─ types/
```

## Paleta

Tomada de la imagen “Tonos neutros del color principal”: escala `brand-*` (violeta oscuro neutro, `#301f4b` en 900) y acento `accent-*` (violeta vivo `#5b14f0`). Se define en `src/index.css` dentro de `@theme`; cambiar esos valores re-colorea toda la app.

## Cómo se conecta con el backend

| Módulo | Endpoints usados |
|---|---|
| Login | `POST /auth/login` (el `id` del profesor se lee del claim `sub` del JWT) |
| Cursos | `GET /cursos/profesor/:id`, `POST /cursos`, `PATCH /cursos/:id`, `DELETE /cursos/:id` (baja lógica) |
| Estudiantes | `GET /estudiantes/curso/:cursoId`, `POST`, `PATCH /:id`, `DELETE /:id` (baja lógica) |
| Sesiones | `GET /sala-test/curso/:cursoId`, `POST /sala-test` |
| Estadísticas | `GET /estadisticas/curso/:salaId`, `GET /estadisticas/curso/:salaId/pdf` (Blob) |

El interceptor de `src/services/api.ts` agrega `Authorization: Bearer <token>` a toda petición salvo login/registro, y cierra sesión automáticamente ante un 401.

## ⚠️ Lo que falta o no coincide en el backend

Estos puntos están en el código del zip y afectan al frontend; no los modifiqué porque pediste solo el front.

1. **Registrar pruebas no tiene endpoint.** `ParticipacionesService.registrarPrueba()` existe, pero `ParticipacionesTestController` está vacío. El front espera:
   - `POST /api/participaciones-test` con `{ salaId, estudianteId, tipoPrueba, tiempoSegundos?, distanciaMetros?, frecuenciaCardiacaFinal? }` → devuelve la participación con `vo2MaxCalculado` y `valoracion`.
   - `GET /api/participaciones-test/sala/:salaId` (opcional, para precargar resultados).
   ```ts
   @Controller('participaciones-test')
   export class ParticipacionesTestController {
     constructor(private readonly s: ParticipacionesService) {}
     @Post() registrar(@Body() body: any) { return this.s.registrarPrueba(body); }
     @Get('sala/:salaId') porSala(@Param('salaId') id: string) { return this.s.obtenerPorSala(+id); }
   }
   ```
2. **Ruta del PDF.** `EstadisticasService.generarReportePdfCurso()` existe, pero `EstadisticasController` solo expone `GET curso/:salaId`. Falta `GET curso/:salaId/pdf` que responda el `Buffer` con `Content-Type: application/pdf`.
3. **Tipos de test.** `TipoTestService` devuelve texto, no datos. El front usa un catálogo local (Rockport id 1, Cooper id 2) en `src/services/tests.service.ts`; ajusta los IDs a los de tu tabla `tipos_test`.
4. **Nombres de campos de estudiante.** El controller recibe `apellido`/`peso` pero la entidad guarda `apellidos`/`pesoKg`. El front envía ambos nombres; unifícalos en el backend.
5. **`@JoinColumn({ name: 'cursoId ' })`** (con espacio al final) en `Estudiante` y `SalaTest`, y `'estudianteId '` en `ParticipacionesTest`: la relación no queda enlazada. Por eso el front cuenta estudiantes con `GET /estudiantes/curso/:id` y no con `curso.estudiantes`.
6. **Entidad `ParticipacionesTest`:** `frecuenciaCariacaFinal` (typo), sin columna `estudianteId` y `vo2MaxCalculado` como `varchar`. El front normaliza ambos nombres y convierte a número.
7. **Sesiones cerradas.** `PATCH /sala-test/:id/cerrar` las oculta de los listados, por eso el front no ofrece “finalizar” (perderías acceso a sus estadísticas).
8. **Sin guards.** `JwtAuthGuard` existe pero no está aplicado a ningún controller; el front ya envía el token para cuando lo actives.
9. Un mismo estudiante puede registrarse varias veces en una sesión (no hay `upsert`); el front bloquea la fila tras el primer registro.
