import { RateLimitGuard } from './rate-limit/rate-limit.guard.js';
import { RateLimitService } from './rate-limit/rate-limit.service.js';
import { RATE_LIMIT_KEY } from './rate-limit/rate-limit.decorator.js';
import { HttpException } from '@nestjs/common';

describe('RateLimitGuard', () => {
  const ctx = (ip: string) => ({ getHandler: () => 'h', getClass: () => 'c', switchToHttp: () => ({ getRequest: () => ({ ip, headers: {} }) }) }) as never;
  const reflector = (meta: Record<string, unknown>) => ({ getAllAndOverride: (k: string) => meta[k] });

  it('aplica el límite específico por IP y deja pasar a otras IP', () => {
    const guard = new RateLimitGuard(new RateLimitService(), reflector({ [RATE_LIMIT_KEY]: { cubo: 'x', max: 2, ventanaMs: 60_000 } }) as never, { get: () => undefined } as never);
    expect(guard.canActivate(ctx('1.1.1.1'))).toBe(true);
    expect(guard.canActivate(ctx('1.1.1.1'))).toBe(true);
    expect(() => guard.canActivate(ctx('1.1.1.1'))).toThrow(HttpException);
    expect(guard.canActivate(ctx('2.2.2.2'))).toBe(true);
  });
  it('aplica el límite general a cualquier ruta', () => {
    const guard = new RateLimitGuard(new RateLimitService(), reflector({}) as never, { get: (k: string) => (k === 'RATE_LIMIT_GENERAL_MAX' ? '3' : undefined) } as never);
    for (let i = 0; i < 3; i++) guard.canActivate(ctx('9.9.9.9'));
    expect(() => guard.canActivate(ctx('9.9.9.9'))).toThrow(HttpException);
  });
});
