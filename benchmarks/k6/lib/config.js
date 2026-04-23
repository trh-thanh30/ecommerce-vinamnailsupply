export const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

export const API_PREFIX = (__ENV.API_PREFIX || '/api/v1').replace(/\/$/, '');

export const TARGET_VUS = Number(__ENV.VUS || 100);
export const WARMUP_VUS = Number(__ENV.WARMUP_VUS || Math.max(10, Math.floor(TARGET_VUS / 5)));

export const COMMON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'User-Agent': 'ecommerce-base-k6/1.0',
};

export function apiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${API_PREFIX}${normalizedPath}`;
}

export function rootUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
}
