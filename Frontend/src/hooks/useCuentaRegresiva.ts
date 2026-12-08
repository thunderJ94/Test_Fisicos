import { useCallback, useEffect, useRef, useState } from 'react';

export type EstadoCronometro = 'inactivo' | 'corriendo' | 'pausado' | 'terminado';

interface Opciones {
  /** Se llama cuando cambia el segundo entero que falta (1 vez por segundo, no por tick). */
  onSegundo?: (restantes: number) => void;
  onTerminar?: () => void;
}

/**
 * Cuenta regresiva EXACTA: no suma "ticks", compara contra una hora límite (Date.now),
 * así no se desfasa si la pestaña se suspende o el celular se bloquea un instante.
 */
export function useCuentaRegresiva(totalSegundos: number, { onSegundo, onTerminar }: Opciones = {}) {
  const [restanteMs, setRestanteMs] = useState(totalSegundos * 1000);
  const [estado, setEstado] = useState<EstadoCronometro>('inactivo');
  const limite = useRef(0);
  const ultimoSegundo = useRef(totalSegundos);
  const cbSegundo = useRef(onSegundo);
  const cbTerminar = useRef(onTerminar);
  cbSegundo.current = onSegundo;
  cbTerminar.current = onTerminar;

  useEffect(() => {
    if (estado !== 'corriendo') return;
    const id = window.setInterval(() => {
      const ms = Math.max(0, limite.current - Date.now());
      setRestanteMs(ms);
      const seg = Math.ceil(ms / 1000);
      if (seg !== ultimoSegundo.current) {
        ultimoSegundo.current = seg;
        cbSegundo.current?.(seg);
      }
      if (ms <= 0) {
        window.clearInterval(id);
        setEstado('terminado');
        cbTerminar.current?.();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [estado]);

  const iniciar = useCallback(() => {
    limite.current = Date.now() + restanteMs;
    setEstado('corriendo');
  }, [restanteMs]);

  const pausar = useCallback(() => {
    setRestanteMs(Math.max(0, limite.current - Date.now()));
    setEstado('pausado');
  }, []);

  const reiniciar = useCallback(() => {
    setRestanteMs(totalSegundos * 1000);
    ultimoSegundo.current = totalSegundos;
    setEstado('inactivo');
  }, [totalSegundos]);

  return { restanteMs, estado, iniciar, pausar, reiniciar };
}
