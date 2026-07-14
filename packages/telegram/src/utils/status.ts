import type { TelegramStatus } from '@/telegram.types.js';

export function normalizeTelegramStatus(value: string | undefined): TelegramStatus {
  if (value === 'failure' || value === 'failed' || value === 'false') return 'failed';
  if (value === 'started' || value === 'running' || value === 'in_progress') return 'running';
  if (value === 'cancelled' || value === 'canceled') return 'cancelled';
  if (value === 'skipped' || value === 'skip') return 'skipped';
  return 'success';
}
