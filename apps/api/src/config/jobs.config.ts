import { registerAs } from '@nestjs/config';

function parseBoolean(value: string | undefined, fallback: boolean) {
  if (value === undefined) return fallback;
  return !['false', '0', 'no', 'off'].includes(value.toLowerCase());
}

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export default registerAs('jobs', () => ({
  timezone: process.env.TZ ?? 'Asia/Ho_Chi_Minh',
  exampleCron: process.env.EXAMPLE_CRON ?? '0 2 * * *',
  guestCustomerCleanup: {
    enabled: parseBoolean(process.env.GUEST_CUSTOMER_CLEANUP_ENABLED, true),
    cron: process.env.GUEST_CUSTOMER_CLEANUP_CRON ?? '0 3 * * *',
    ttlDays: parsePositiveInt(process.env.GUEST_CUSTOMER_CLEANUP_TTL_DAYS, 7),
    batchSize: parsePositiveInt(
      process.env.GUEST_CUSTOMER_CLEANUP_BATCH_SIZE ?? '500',
      500,
    ),
    lockTtlSeconds: parsePositiveInt(
      process.env.GUEST_CUSTOMER_CLEANUP_LOCK_TTL_SECONDS,
      3600,
    ),
  },
  productImportSessionCleanup: {
    enabled: parseBoolean(
      process.env.PRODUCT_IMPORT_SESSION_CLEANUP_ENABLED,
      true,
    ),
    cron: process.env.PRODUCT_IMPORT_SESSION_CLEANUP_CRON ?? '0 0 * * *',
    ttlDays: parsePositiveInt(
      process.env.PRODUCT_IMPORT_SESSION_CLEANUP_TTL_DAYS,
      7,
    ),
    batchSize: parsePositiveInt(
      process.env.PRODUCT_IMPORT_SESSION_CLEANUP_BATCH_SIZE,
      100,
    ),
    lockTtlSeconds: parsePositiveInt(
      process.env.PRODUCT_IMPORT_SESSION_CLEANUP_LOCK_TTL_SECONDS,
      3600,
    ),
  },
}));
