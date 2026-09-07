import { readFileSync } from 'node:fs';
import type { TelegramJobSummary } from '@/telegram.types.js';

export function parseTelegramJobs(
  jobsJson: string | undefined,
  jobsJsonFile?: string,
): TelegramJobSummary[] | undefined {
  const value = jobsJsonFile ? readFileSync(jobsJsonFile, 'utf8') : jobsJson;
  if (!value) return undefined;

  const parsed = JSON.parse(value) as TelegramJobSummary[];
  if (!Array.isArray(parsed)) {
    throw new Error('Telegram jobs JSON must be an array');
  }

  return parsed;
}
