const IS_SERVER = typeof window === 'undefined';
const STORAGE_KEY = 'at';

let accessToken: string | null = !IS_SERVER ? localStorage.getItem(STORAGE_KEY) : null;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string): void => {
    accessToken = token;
    if (!IS_SERVER) {
      localStorage.setItem(STORAGE_KEY, token);
    }
  },
  clear: (): void => {
    accessToken = null;
    if (!IS_SERVER) {
      localStorage.removeItem(STORAGE_KEY);
    }
  },
};
