import { RolesGuard } from './guards/roles/roles.guard.js';
import { AuthController } from './auth.controller.js';
import { ROLES_KEY } from './decorators/roles.decorator.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

/** Contexto mínimo que apunta a un método real del AuthController. */
const contexto = (rol: TipoRol, metodo: keyof AuthController) =>
  ({
    getHandler: () => AuthController.prototype[metodo],
    getClass: () => AuthController,
    switchToHttp: () => ({ getRequest: () => ({ user: { sub: 1, email: 'x', rol } }) }),
  }) as never;

const reflector = {
  getAllAndOverride: (clave: string, objetivos: unknown[]) => {
    for (const o of objetivos) {
      const v = Reflect.getMetadata(clave, o as object);
      if (v !== undefined) return v;
    }
    return undefined;
  },
};

describe('acceso a los registros de auditoría', () => {
  const guard = new RolesGuard(reflector as never);

  it('el endpoint declara únicamente el rol ADMIN', () => {
    expect(Reflect.getMetadata(ROLES_KEY, AuthController.prototype.logs)).toEqual([TipoRol.ADMIN]);
  });
  it('ADMIN accede', () => {
    expect(guard.canActivate(contexto(TipoRol.ADMIN, 'logs'))).toBe(true);
  });
  it.each([TipoRol.PROFESOR, TipoRol.ESTUDIANTE])('%s recibe 403', (rol) => {
    expect(() => guard.canActivate(contexto(rol, 'logs'))).toThrow();
  });
});
