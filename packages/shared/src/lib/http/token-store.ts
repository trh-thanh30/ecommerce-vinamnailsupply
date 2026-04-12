const IS_SERVER = typeof window === 'undefined';
const STORAGE_KEY = 'at';
const RT_FLAG_KEY = 'has_rt';

let accessToken: string | null = !IS_SERVER ? localStorage.getItem(STORAGE_KEY) : null;
let hasRT: boolean = !IS_SERVER ? localStorage.getItem(RT_FLAG_KEY) === '1' : false;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
    if (!IS_SERVER) {
      if (token) {
        localStorage.setItem(STORAGE_KEY, token);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  },
  clear: (): void => {
    accessToken = null;
    hasRT = false;
    if (!IS_SERVER) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(RT_FLAG_KEY);
    }
  },
  clearAccessToken: (): void => {
    accessToken = null;
    if (!IS_SERVER) {
      localStorage.removeItem(STORAGE_KEY);
    }
  },
  hasRefreshToken: (): boolean => hasRT,
  setRefreshTokenFlag: (): void => {
    hasRT = true;
    if (!IS_SERVER) {
      localStorage.setItem(RT_FLAG_KEY, '1');
    }
  },
  clearRefreshTokenFlag: (): void => {
    hasRT = false;
    if (!IS_SERVER) {
      localStorage.removeItem(RT_FLAG_KEY);
    }
  },
};
