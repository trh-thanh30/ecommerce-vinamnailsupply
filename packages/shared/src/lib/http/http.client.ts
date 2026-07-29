import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import toast from '../../hooks/use-toast';
import { resolveApiBaseUrl } from './base-url';
import { tokenStore } from './token-store';
import { ApiError, type RefreshTokenResponse } from './types';

// ─── Global Sign-out Registry ─────────────────────────────────────────────────

let onUnauthenticated: (() => void) | null = null;

export const setOnUnauthenticated = (callback: () => void) => {
  onUnauthenticated = callback;
};

function handleSignOut() {
  tokenStore.clear();
  if (onUnauthenticated) {
    onUnauthenticated();
  }
}

function hasRefreshTokenCookie(): boolean {
  return tokenStore.hasRefreshToken();
}

function isAccessTokenAuthMessage(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes('invalid or expired access token') ||
    normalized.includes('access token not found in authorization header')
  );
}

function isSilentAuthMessage(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    isAccessTokenAuthMessage(message) ||
    normalized.includes('user not found') ||
    normalized.includes('refresh token is missing') ||
    normalized.includes('invalid or expired refresh token') ||
    normalized.includes('refresh token not found')
  );
}

function isCurrentUserLookup(url: string | undefined): boolean {
  return url === '/auth/me' || url?.endsWith('/auth/me') === true;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = resolveApiBaseUrl({
  isServer: typeof window === 'undefined',
  publicBaseUrl: process.env.NEXT_PUBLIC_API_URL,
  serverBaseUrl: process.env.SERVER_API_URL,
});
const REFRESH_ENDPOINT = '/auth/refresh';
const AUTH_CONTEXT_HEADER = 'X-Auth-Context';

// ─── Axios Instance ───────────────────────────────────────────────────────────

export const http: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send httpOnly refresh_token cookie automatically
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── State for refresh queue ──────────────────────────────────────────────────

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token!);
    }
  });
  refreshQueue = [];
};

function isTokenExpired(token: string, skewSeconds = 30): boolean {
  try {
    const [, payload] = token.split('.');
    if (!payload) return true;

    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      exp?: number;
    };

    if (!decoded.exp) return true;

    return decoded.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

async function refreshAccessToken(): Promise<string> {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      refreshQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;

  try {
    const { data } = await axios.post<{ data: RefreshTokenResponse }>(
      `${BASE_URL}${REFRESH_ENDPOINT}`,
      {},
      {
        withCredentials: true,
        headers: {
          [AUTH_CONTEXT_HEADER]: tokenStore.getAuthContext(),
        },
      },
    );

    const newToken = data.data.access_token;
    tokenStore.set(newToken);
    processQueue(null, newToken);
    return newToken;
  } catch (refreshError) {
    handleSignOut();
    processQueue(refreshError, null);
    throw refreshError;
  } finally {
    isRefreshing = false;
  }
}

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attach the in-memory access token to every outgoing request.

http.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const isAuthRoute =
      config.url?.includes('/auth/login') ||
      config.url === REFRESH_ENDPOINT ||
      config.url?.includes('/auth/logout');

    let token = tokenStore.get();

    if (!isAuthRoute && token && isTokenExpired(token) && !hasRefreshTokenCookie()) {
      handleSignOut();
      return Promise.reject(
        new ApiError(401, 'Session expired. Please sign in again.', undefined, true),
      );
    }

    if (!isAuthRoute && hasRefreshTokenCookie() && (!token || isTokenExpired(token))) {
      try {
        token = await refreshAccessToken();
      } catch (error) {
        return Promise.reject(buildApiError(error as AxiosError));
      }
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers[AUTH_CONTEXT_HEADER] = tokenStore.getAuthContext();

    return config;
  },
  (error: unknown) => Promise.reject(error),
);

// ─── Response Interceptor ─────────────────────────────────────────────────────
// On 401 → silently call the refresh endpoint, swap in the new access token,
// then replay the original request. All other requests that arrive while
// refresh is in flight are queued and replayed once the token arrives.

http.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 404 && isCurrentUserLookup(originalRequest.url)) {
      handleSignOut();
      return Promise.reject(buildApiError(error, true));
    }

    // Only intercept 401 responses that haven't already been retried
    // Do not attempt refresh for login endpoints
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url === REFRESH_ENDPOINT ||
      !hasRefreshTokenCookie()
    ) {
      if (error.response?.status === 401) {
        handleSignOut();
      }
      return Promise.reject(buildApiError(error, true));
    }

    if (isRefreshing) {
      // Queue the request until the current refresh completes
      return new Promise<AxiosResponse>((resolve, reject) => {
        refreshQueue.push({
          resolve: (token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(http(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();

      // Replay original request with new token
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return http(originalRequest);
    } catch (refreshError) {
      // For refresh failures, we want the toast to show
      return Promise.reject(buildApiError(refreshError as AxiosError));
    }
  },
);

// ─── Helper ───────────────────────────────────────────────────────────────────

function buildApiError(error: AxiosError | unknown, suppressToast = false): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const resData = error.response?.data;

    // The backend returns { success: false, error: { message, code, details }, meta: { ... } }
    const message =
      resData?.error?.message ?? resData?.message ?? error.message ?? 'An unknown error occurred';

    const silent = suppressToast || (status === 401 && isSilentAuthMessage(message));

    if (!silent) {
      toast.error(message);
    }

    return new ApiError(status, message, resData, silent);
  }

  const unknownMessage = String(error);
  if (!suppressToast) {
    toast.error(unknownMessage);
  }
  return new ApiError(0, unknownMessage, undefined, suppressToast);
}
