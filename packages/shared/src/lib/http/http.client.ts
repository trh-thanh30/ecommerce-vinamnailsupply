import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import toast from '../../hooks/use-toast';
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

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
const REFRESH_ENDPOINT = '/auth/refresh';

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

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attach the in-memory access token to every outgoing request.

http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenStore.get();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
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
    isRefreshing = true;

    try {
      const { data } = await axios.post<{ data: RefreshTokenResponse }>(
        `${BASE_URL}${REFRESH_ENDPOINT}`,
        {},
        { withCredentials: true },
      );

      const newToken = data.data.access_token;
      tokenStore.set(newToken);
      processQueue(null, newToken);

      // Replay original request with new token
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return http(originalRequest);
    } catch (refreshError) {
      // Refresh failed → clear token and reject all queued requests
      handleSignOut();
      processQueue(refreshError, null);
      // For refresh failures, we want the toast to show
      return Promise.reject(buildApiError(refreshError as AxiosError));
    } finally {
      isRefreshing = false;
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

    const silent = suppressToast || (status === 401 && isAccessTokenAuthMessage(message));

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
