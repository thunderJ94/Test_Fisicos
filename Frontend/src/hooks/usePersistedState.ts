import { useCallback, useState } from 'react';
import { storage } from '../utils/storage';

/** useState que recuerda su valor (string) en localStorage. */
export function usePersistedState(key: string, initial = ''): [string, (v: string) => void] {
  const [value, setValue] = useState<string>(() => storage.get(key) ?? initial);
  const update = useCallback(
    (v: string) => {
      setValue(v);
      if (v) storage.set(key, v);
      else storage.remove(key);
    },
    [key],
  );
  return [value, update];
}
