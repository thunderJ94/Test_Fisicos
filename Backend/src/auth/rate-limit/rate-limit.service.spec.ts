import { HttpException } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service.js';

describe('RateLimitService', () => {
  it('permite hasta el máximo y luego responde 429', () => {
    const rl = new RateLimitService();
    for (let i = 0; i < 3; i++) expect(() => rl.consumir('k', 3, 60_000)).not.toThrow();
    expect(() => rl.consumir('k', 3, 60_000)).toThrow(HttpException);
  });

  it('cuenta cada clave por separado', () => {
    const rl = new RateLimitService();
    for (let i = 0; i < 3; i++) rl.consumir('a', 3, 60_000);
    expect(() => rl.consumir('b', 3, 60_000)).not.toThrow();
  });

  it('reinicia el contador al vencer la ventana', () => {
    vi.useFakeTimers();
    try {
      const rl = new RateLimitService();
      for (let i = 0; i < 3; i++) rl.consumir('k', 3, 1_000);
      vi.advanceTimersByTime(1_001);
      expect(() => rl.consumir('k', 3, 1_000)).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('RateLimitService (ampliado)', () => {
  it('verificar no suma; incrementar sí; reiniciar limpia', () => {
    const rl = new RateLimitService();
    rl.incrementar('f', 60_000);
    rl.incrementar('f', 60_000);
    expect(() => rl.verificar('f', 3)).not.toThrow();
    rl.incrementar('f', 60_000);
    expect(() => rl.verificar('f', 3)).toThrow(HttpException);
    rl.reiniciar('f');
    expect(() => rl.verificar('f', 3)).not.toThrow();
  });

  it('acota el número de claves para no agotar la memoria', () => {
    const rl = new RateLimitService();
    for (let i = 0; i < 10_500; i++) rl.consumir(`k${i}`, 5, 600_000);
    expect((rl as unknown as { contadores: Map<string, unknown> }).contadores.size).toBeLessThanOrEqual(10_000);
  });
});
