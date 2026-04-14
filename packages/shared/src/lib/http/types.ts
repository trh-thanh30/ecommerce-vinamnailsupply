import type { ApiResponse } from '../../types';

/**
 * Shapes & constants shared across the http module.
 */

// ─── Refresh Token Response ────────────────────────────────────────────────────

export interface RefreshTokenResponse {
  access_token: string;
}

// ─── API Error ─────────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly message: string,
    public readonly data?: unknown,
    public readonly silent: boolean = false,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isSilentAuthError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.silent;
}

// ─── Re-export ApiResponse for convenience ────────────────────────────────────

export type { ApiResponse };
