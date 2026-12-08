import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('responde ok sin exponer detalles cuando PostgreSQL contesta', async () => {
    const r = await new HealthController({ query: async () => [{ '?column?': 1 }] } as never).estado();
    expect(Object.keys(r).sort()).toEqual(['database', 'status', 'timestamp']);
    expect(r).toMatchObject({ status: 'ok', database: 'up' });
  });
  it('responde 503 genérico si la base falla (sin filtrar el error interno)', async () => {
    const ctl = new HealthController({ query: async () => { throw new Error('password authentication failed for user "secreto"'); } } as never);
    const err = await ctl.estado().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ServiceUnavailableException);
    expect(JSON.stringify((err as ServiceUnavailableException).getResponse())).not.toContain('secreto');
  });
});
