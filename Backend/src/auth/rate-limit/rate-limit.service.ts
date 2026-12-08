import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_CLAVES = 10_000;
const MENSAJE = 'Demasiadas solicitudes. Espera unos minutos antes de volver a intentarlo.';

/**
 * Limitador en memoria (ventana fija).
 * LIMITACIÓN: los contadores viven en el proceso. Con UNA instancia (Render Free/Starter sin escalar) es exacto;
 * con varias instancias cada una cuenta por separado (el límite efectivo se multiplica). Para escalar horizontalmente
 * habría que mover los contadores a un almacén compartido (Redis). El bloqueo de cuentas por intentos fallidos,
 * en cambio, vive en PostgreSQL y SÍ es compartido entre instancias.
 */
@Injectable()
export class RateLimitService {
  private readonly contadores = new Map<string, { cuenta: number; expira: number }>();

  /** Suma 1 al contador de `clave` y lanza 429 si supera `max` dentro de `ventanaMs`. */
  consumir(clave: string, max: number, ventanaMs: number): void {
    const ahora = Date.now();
    this.mantener(ahora);
    const actual = this.contadores.get(clave);
    if (!actual || actual.expira <= ahora) {
      this.contadores.set(clave, { cuenta: 1, expira: ahora + ventanaMs });
      return;
    }
    actual.cuenta += 1;
    if (actual.cuenta > max) throw this.error();
  }

  /** Lanza 429 si `clave` ya alcanzó `max`, sin sumar. */
  verificar(clave: string, max: number): void {
    const actual = this.contadores.get(clave);
    if (actual && actual.expira > Date.now() && actual.cuenta >= max) throw this.error();
  }

  /** Suma 1 sin lanzar (p. ej. para contar solo los intentos fallidos). */
  incrementar(clave: string, ventanaMs: number): void {
    const ahora = Date.now();
    this.mantener(ahora);
    const actual = this.contadores.get(clave);
    if (!actual || actual.expira <= ahora) this.contadores.set(clave, { cuenta: 1, expira: ahora + ventanaMs });
    else actual.cuenta += 1;
  }

  reiniciar(clave: string): void {
    this.contadores.delete(clave);
  }

  private error() {
    return new HttpException(MENSAJE, HttpStatus.TOO_MANY_REQUESTS);
  }

  /** Limpia vencidos y acota el tamaño: un atacante con muchas claves distintas no puede agotar la memoria. */
  private mantener(ahora: number) {
    if (this.contadores.size < MAX_CLAVES) return;
    for (const [k, v] of this.contadores) if (v.expira <= ahora) this.contadores.delete(k);
    while (this.contadores.size >= MAX_CLAVES) {
      const primera = this.contadores.keys().next().value;
      if (primera === undefined) break;
      this.contadores.delete(primera);
    }
  }
}
