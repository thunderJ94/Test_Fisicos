import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '../auth/decorators/public.decorator.js';
import { SkipRateLimit } from '../auth/rate-limit/rate-limit.decorator.js';

const TIMEOUT_BD_MS = 4_000;

/** GET /api/health (con PostgreSQL) y GET /api/health/live (solo proceso). No expone configuración ni errores internos. */
@ApiTags('Health')
@Public()
@SkipRateLimit()
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Estado del servicio y de la conexión con PostgreSQL' })
  async estado() {
    let temporizador: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise((_, rechazar) => {
          temporizador = setTimeout(() => rechazar(new Error('timeout')), TIMEOUT_BD_MS);
        }),
      ]);
      return { status: 'ok', database: 'up', timestamp: new Date().toISOString() };
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'down', timestamp: new Date().toISOString() });
    } finally {
      if (temporizador) clearTimeout(temporizador);
    }
  }

  @Get('live')
  @ApiOperation({ summary: 'El proceso está en ejecución (no consulta la base de datos)' })
  vivo() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
