import { createHash } from 'crypto';

export function normalizeIdentifier(identifier: string): string {
  return identifier.trim().toLowerCase();
}

export function hashIdentifier(identifier: string): string {
  return createHash('sha256')
    .update(normalizeIdentifier(identifier))
    .digest('hex')
    .slice(0, 24);
}
