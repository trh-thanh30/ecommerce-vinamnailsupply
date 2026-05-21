const IS_SERVER = typeof window === 'undefined';
const LEGACY_STORAGE_KEY = 'at';
const LEGACY_RT_FLAG_KEY = 'has_rt';

type AuthContext = 'client' | 'admin';

type TokenStoreConfig = {
  storageKey: string;
  refreshFlagKey: string;
  refreshFlagCookieName: string;
  authContext: AuthContext;
};

let config: TokenStoreConfig = {
  storageKey: LEGACY_STORAGE_KEY,
  refreshFlagKey: LEGACY_RT_FLAG_KEY,
  refreshFlagCookieName: LEGACY_RT_FLAG_KEY,
  authContext: 'client',
};

let accessToken: string | null = !IS_SERVER ? localStorage.getItem(config.storageKey) : null;
let hasRT: boolean = !IS_SERVER ? localStorage.getItem(config.refreshFlagKey) === '1' : false;

function hasRefreshTokenCookie(): boolean {
  if (IS_SERVER) return false;

  return document.cookie
    .split(';')
    .map((item) => item.trim())
    .some((item) => item === `${config.refreshFlagCookieName}=1`);
}

function hasRefreshTokenFlag(): boolean {
  if (IS_SERVER) return false;
  return localStorage.getItem(config.refreshFlagKey) === '1';
}

function clearCookie(name: string): void {
  if (IS_SERVER) return;

  document.cookie = `${name}=; Max-Age=0; path=/`;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

function clearRefreshFlagCookie(): void {
  clearCookie(config.refreshFlagCookieName);
  clearCookie(LEGACY_RT_FLAG_KEY);
}

export const tokenStore = {
  configure: (nextConfig: TokenStoreConfig): void => {
    config = nextConfig;
    accessToken = !IS_SERVER ? localStorage.getItem(config.storageKey) : null;
    hasRT = !IS_SERVER ? localStorage.getItem(config.refreshFlagKey) === '1' : false;

    if (!IS_SERVER) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(LEGACY_RT_FLAG_KEY);
    }
  },
  getAuthContext: (): AuthContext => config.authContext,
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
    if (!IS_SERVER) {
      if (token) {
        localStorage.setItem(config.storageKey, token);
      } else {
        localStorage.removeItem(config.storageKey);
      }
    }
  },
  clear: (): void => {
    accessToken = null;
    hasRT = false;
    if (!IS_SERVER) {
      localStorage.removeItem(config.storageKey);
      localStorage.removeItem(config.refreshFlagKey);
      clearRefreshFlagCookie();
    }
  },
  clearAccessToken: (): void => {
    accessToken = null;
    if (!IS_SERVER) {
      localStorage.removeItem(config.storageKey);
    }
  },
  hasRefreshToken: (): boolean => {
    const hasCookie = hasRefreshTokenCookie();
    if (hasCookie) {
      hasRT = true;
      if (!IS_SERVER) {
        localStorage.setItem(config.refreshFlagKey, '1');
      }
      return true;
    }

    hasRT = false;
    if (!IS_SERVER && hasRefreshTokenFlag()) {
      localStorage.removeItem(config.refreshFlagKey);
    }
    return false;
  },
  setRefreshTokenFlag: (): void => {
    hasRT = true;
    if (!IS_SERVER) {
      localStorage.setItem(config.refreshFlagKey, '1');
    }
  },
  clearRefreshTokenFlag: (): void => {
    hasRT = false;
    if (!IS_SERVER) {
      localStorage.removeItem(config.refreshFlagKey);
      clearRefreshFlagCookie();
    }
  },
};
