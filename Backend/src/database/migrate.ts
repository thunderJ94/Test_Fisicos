import { crearDataSourceMigraciones } from './data-source.js';

/**
 * Uso:  node dist/database/migrate.js [up|revert|show]
 *   up      aplica las migraciones pendientes (por defecto)
 *   revert  revierte la última migración
 *   show    lista el estado de las migraciones
 */
async function main() {
  try {
    (process as unknown as { loadEnvFile?: (p?: string) => void }).loadEnvFile?.('.env');
  } catch {
    /* sin .env: se usa el entorno */
  }

  const comando = process.argv[2] ?? 'up';
  if (!['up', 'revert', 'show'].includes(comando)) {
    console.error('Comando no válido. Usa: up | revert | show');
    process.exit(2);
  }

  const ds = crearDataSourceMigraciones();
  await ds.initialize();
  try {
    if (comando === 'up') {
      const aplicadas = await ds.runMigrations({ transaction: 'each' });
      console.log(aplicadas.length ? `Migraciones aplicadas: ${aplicadas.map((m) => m.name).join(', ')}` : 'Sin migraciones pendientes.');
    } else if (comando === 'revert') {
      await ds.undoLastMigration({ transaction: 'each' });
      console.log('Última migración revertida.');
    } else {
      const pendientes = await ds.showMigrations();
      console.log(pendientes ? 'Hay migraciones pendientes.' : 'Base de datos al día.');
    }
  } finally {
    await ds.destroy();
  }
}

main().catch((e: unknown) => {
  console.error('Fallo en la migración:', e instanceof Error ? e.message : 'error desconocido');
  process.exit(1);
});
