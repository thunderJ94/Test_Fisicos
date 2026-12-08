import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { cursosService } from '../services/cursos.service';
import { getErrorMessage } from '../services/api';
import type { Curso } from '../types';

/** Carga los cursos activos del profesor autenticado. */
export function useCursos() {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setCursos(await cursosService.listar(user.id, user.rol));
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudieron cargar los cursos.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { cursos, loading, error, reload };
}
