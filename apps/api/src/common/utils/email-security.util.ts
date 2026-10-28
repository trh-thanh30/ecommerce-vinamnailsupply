import { createHash } from 'crypto';

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function maskEmail(email: string): string {
  const [localPart, domain] = email.trim().split('@');

  if (!localPart || !domain) {
    return '[invalid-email]';
  }

  const visiblePrefix = localPart.slice(0, Math.min(2, localPart.length));
  return `${visiblePrefix}***@${domain}`;
}

export function redactEmails(value: unknown): string {
  const message = value instanceof Error ? value.message : String(value);
  return message.replace(EMAIL_PATTERN, (email) => maskEmail(email));
}

export function createEmailFingerprint(...parts: string[]): string {
  return createHash('sha256')
    .update(parts.map((part) => part.trim().toLowerCase()).join('\u0000'))
    .digest('hex')
    .slice(0, 24);
}
