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
    }
  },
  clearAccessToken: (): void => {
    accessToken = null;
    if (!IS_SERVER) {
      localStorage.removeItem(config.storageKey);
    }
  },
  hasRefreshToken: (): boolean => {
    if (hasRT) return true;

    const hasCookie = hasRefreshTokenCookie();
    if (hasCookie) {
      hasRT = true;
      if (!IS_SERVER) {
        localStorage.setItem(config.refreshFlagKey, '1');
      }
    }

    return hasCookie;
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
    }
  },
};
