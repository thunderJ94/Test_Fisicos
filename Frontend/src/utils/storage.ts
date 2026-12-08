/** Acceso seguro a localStorage (puede lanzar en modo privado o con datos bloqueados). */
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* sin almacenamiento disponible */
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      /* sin almacenamiento disponible */
    }
  },
};

export const TOKEN_KEY = 'tf_token';
export const USER_KEY = 'tf_user';
