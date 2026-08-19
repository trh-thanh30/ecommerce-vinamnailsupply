import { Throttle } from '@nestjs/throttler';
import { hashAuthIdentifier } from './auth-security.util';

type AuthThrottleRequest = {
  ip?: unknown;
  socket?: { remoteAddress?: unknown };
  body?: Record<string, unknown>;
};

type AuthThrottleOptions = Parameters<typeof Throttle>[0];

function readPositiveEnv(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

export function getAuthIpTracker(request: AuthThrottleRequest): string {
  return typeof request.ip === 'string'
    ? request.ip
    : typeof request.socket?.remoteAddress === 'string'
      ? request.socket.remoteAddress
      : 'unknown-ip';
}

export function getAuthIdentifierTracker(request: AuthThrottleRequest): string {
  const body = request.body ?? {};
  const identifier =
    body.usernameOrEmail ?? body.email ?? body.sessionId ?? 'anonymous';

  return hashAuthIdentifier(String(identifier));
}

export const ADMIN_LOGIN_THROTTLE: AuthThrottleOptions = {
  default: {
    limit: () => readPositiveEnv('ADMIN_LOGIN_RATE_LIMIT_MAX', 5),
    ttl: () => readPositiveEnv('ADMIN_LOGIN_RATE_LIMIT_TTL', 60) * 1000,
    blockDuration: () =>
      readPositiveEnv('ADMIN_LOGIN_BLOCK_DURATION', 300) * 1000,
    getTracker: getAuthIpTracker,
  },
  'auth-identifier': {
    limit: () => readPositiveEnv('ADMIN_LOGIN_RATE_LIMIT_MAX', 5),
    ttl: () => readPositiveEnv('ADMIN_LOGIN_RATE_LIMIT_TTL', 60) * 1000,
    blockDuration: () =>
      readPositiveEnv('ADMIN_LOGIN_BLOCK_DURATION', 300) * 1000,
    getTracker: getAuthIdentifierTracker,
  },
};

export const AUTH_RECOVERY_THROTTLE: AuthThrottleOptions = {
  default: {
    limit: () => readPositiveEnv('AUTH_RECOVERY_RATE_LIMIT_MAX', 3),
    ttl: () => readPositiveEnv('AUTH_RECOVERY_RATE_LIMIT_TTL', 900) * 1000,
    blockDuration: () =>
      readPositiveEnv('AUTH_RECOVERY_BLOCK_DURATION', 900) * 1000,
    getTracker: getAuthIpTracker,
  },
  'auth-identifier': {
    limit: () => readPositiveEnv('AUTH_RECOVERY_RATE_LIMIT_MAX', 3),
    ttl: () => readPositiveEnv('AUTH_RECOVERY_RATE_LIMIT_TTL', 900) * 1000,
    blockDuration: () =>
      readPositiveEnv('AUTH_RECOVERY_BLOCK_DURATION', 900) * 1000,
    getTracker: getAuthIdentifierTracker,
  },
};
