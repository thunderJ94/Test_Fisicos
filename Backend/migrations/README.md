# Migraciones

**Las migraciones vigentes son las de TypeORM** en `src/database/migrations` (se ejecutan con `npm run migration:run`; ver `../DEPLOYMENT.md`).
`synchronize` está desactivado: el esquema solo cambia con migraciones.

Los scripts `.sql` de esta carpeta (`001_…`, `002_…`) son históricos: su contenido ya está incluido, de forma idempotente, en la migración base
(`1796428800000-BaselineEsquema.ts`). No hace falta ejecutarlos.
