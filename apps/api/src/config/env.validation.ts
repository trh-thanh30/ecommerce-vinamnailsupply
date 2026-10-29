import { INVOICE_TEMPLATE_KEYS } from '@repo/shared/core';
import { z } from 'zod';

const paymentDisabledSchema = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .default('true')
  .transform((value) => value === true || value === 'true');

// define the environment variables schema
export const envSchema = z
  .object({
    // Environment
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),

    // Application
    APP_NAME: z.string().default('nest-basic-prisma'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    PUBLIC_API_URL: z.string().url().optional(),
    INVOICE_TOKEN_SECRET: z.string().optional(),
    INVOICE_TEMPLATE: z.enum(INVOICE_TEMPLATE_KEYS).default('default'),
    PDF_RENDERER_URL: z.string().url().optional(),
    STOREFRONT_REVALIDATION_SECRET: z.string().min(32).optional(),
    STOREFRONT_INTERNAL_URL: z.string().url().optional(),
    PUPPETEER_EXECUTABLE_PATH: z.string().optional(),

    // Database
    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
    DB_USER: z.string().default('postgres'),
    DB_PASSWORD: z.string().default('postgres'),
    DB_NAME: z.string().default('app'),
    DB_SCHEMA: z.string().default('public'),

    // Database URL (will be validated but can be constructed from above)
    DATABASE_URL: z.string(),

    // Docker Database Config (optional, used by docker-compose)
    POSTGRES_USER: z.string().optional(),
    POSTGRES_PASSWORD: z.string().optional(),
    POSTGRES_DB: z.string().optional(),

    // Docker Ports (optional, used by docker-compose)
    DEV_DB_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    PROD_DB_PORT: z.coerce.number().int().min(1).max(65535).optional(),

    // Jobs
    TZ: z.string().default('Asia/Ho_Chi_Minh'),
    EXAMPLE_CRON: z.string().default('0 2 * * *'), // every day at 2:00 AM
    GUEST_CUSTOMER_CLEANUP_ENABLED: z.coerce.boolean().default(true),
    GUEST_CUSTOMER_CLEANUP_CRON: z.string().default('0 3 * * *'),
    GUEST_CUSTOMER_CLEANUP_TTL_DAYS: z.coerce
      .number()
      .int()
      .positive()
      .default(7),
    GUEST_CUSTOMER_CLEANUP_BATCH_SIZE: z.coerce
      .number()
      .int()
      .positive()
      .max(5000)
      .default(500),
    GUEST_CUSTOMER_CLEANUP_LOCK_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(3600),

    // Health Check Configuration
    HEALTH_ENDPOINTS_ENABLED: z.coerce.boolean().default(false),

    // Security & Monitoring
    JWT_ACCESS_SECRET: z.string(),
    JWT_REFRESH_SECRET: z.string(),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    JWT_SECRET: z.string(),
    JWT_EXPIRES_IN: z.string().default('24h'),

    // Email Configuration
    SMTP_HOST: z.string().default('smtp.gmail.com'),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_SECURE: z.coerce.boolean().default(false),
    SMTP_USER: z.string().min(1),
    SMTP_PASS: z.string().min(1),
    EMAIL_FROM: z.string().min(1),
    EMAIL_LOGO_URL: z
      .string()
      .url()
      .default('https://vinamnailsupply.co.uk/logo_pink_280.png'),
    EMAIL_STOREFRONT_URL: z
      .string()
      .url()
      .default('https://vinamnailsupply.co.uk/'),
    ADMIN_URL: z.string().url().default('http://localhost:3002'),
    EMAIL_TEMPLATES_PATH: z.string().default('src/module/email/templates'),

    // Redis Configuration
    REDIS_URL: z.string(),
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    REDIS_PASSWORD: z.string().default(''),

    // File Upload Configuration
    MAX_FILE_SIZE: z.coerce.number().int().positive().default(10485760),

    // Logging Configuration
    LOG_LEVEL: z.string().default('info'),
    LOG_FILE_MAX_SIZE: z.string().default('10m'),
    LOG_FILE_MAX_FILES: z.coerce.number().int().positive().default(5),

    // Rate Limiting
    RATE_LIMIT_TTL: z.coerce.number().int().positive().default(60),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
    ADMIN_LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
    ADMIN_LOGIN_RATE_LIMIT_TTL: z.coerce.number().int().positive().default(60),
    ADMIN_LOGIN_BLOCK_DURATION: z.coerce.number().int().positive().default(300),
    AUTH_RECOVERY_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(3),
    AUTH_RECOVERY_RATE_LIMIT_TTL: z.coerce
      .number()
      .int()
      .positive()
      .default(900),
    AUTH_RECOVERY_BLOCK_DURATION: z.coerce
      .number()
      .int()
      .positive()
      .default(900),
    TRUSTED_PROXY_CIDRS: z.string().optional(),

    // CORS Configuration
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:3000,http://localhost:4200'),

    // Security
    BCRYPT_ROUNDS: z.coerce.number().int().min(1).max(20).default(12),

    // Monitoring
    PROMETHEUS_ENABLED: z.coerce.boolean().default(false),
    METRICS_PORT: z.coerce.number().int().min(1).max(65535).default(9090),
    OPS_TELEGRAM_BOT_TOKEN: z.string().optional(),
    OPS_TELEGRAM_CHAT_ID: z.string().optional(),

    // Storage Configuration
    STORAGE_DRIVER: z.enum(['local', 'minio']).default('local'),
    STORAGE_ROOT_DIR: z.string().default('/app/storage'),
    STORAGE_PUBLIC_DIR_NAME: z.string().default('public'),
    STORAGE_PRIVATE_DIR_NAME: z.string().default('private'),
    STORAGE_TEMP_DIR_NAME: z.string().default('temp'),
    MINIO_ENDPOINT: z.string().default('minio'),
    MINIO_PORT: z.coerce.number().int().min(1).max(65535).default(9000),
    MINIO_USE_SSL: z.coerce.boolean().default(false),
    MINIO_REGION: z.string().default('us-east-1'),
    MINIO_ACCESS_KEY: z.string().optional(),
    MINIO_SECRET_KEY: z.string().optional(),
    MINIO_BUCKET_PUBLIC: z.string().default('ecommerce-public'),
    MINIO_BUCKET_PRIVATE: z.string().default('ecommerce-private'),
    MINIO_BUCKET_TEMP: z.string().default('ecommerce-temp'),

    // CDN / Public Access
    ASSET_CDN_URL: z.string().default('http://localhost:3000/cdn'),

    // File Upload Limits
    ASSET_MAX_FILE_SIZE: z.coerce.number().int().positive().default(10485760), // 10 MB
    ASSET_ALLOWED_MIME_TYPES: z
      .string()
      .default(
        'image/jpeg,image/png,image/gif,image/webp,image/svg+xml,video/mp4,video/quicktime,audio/mpeg,audio/wav,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    PRODUCT_IMPORT_MAX_FILE_SIZE_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(10485760),
    PRODUCT_IMPORT_MAX_ROWS: z.coerce.number().int().positive().default(500),

    // Stripe Configuration
    STRIPE_SECRET_KEY: z.string(),
    STRIPE_WEBHOOK_SECRET: z.string(),
    PAYMENT_DISABLED: paymentDisabledSchema,

    // Cookie Configuration
    COOKIE_DOMAIN: z.string().default('localhost'),
    COOKIE_SECURE: z.coerce.boolean().default(false),
    COOKIE_HTTP_ONLY: z.coerce.boolean().default(true),
    COOKIE_MAX_AGE: z.coerce.number().int().positive().default(604800000),
    COOKIE_PATH: z.string().default('/'),

    // Client Configuration
    POSTCODES_API: z.string().default('https://api.postcodes.io'),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER !== 'minio') {
      return;
    }

    if (!env.MINIO_ACCESS_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MINIO_ACCESS_KEY'],
        message: 'MINIO_ACCESS_KEY is required when STORAGE_DRIVER=minio',
      });
    }

    if (!env.MINIO_SECRET_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MINIO_SECRET_KEY'],
        message: 'MINIO_SECRET_KEY is required when STORAGE_DRIVER=minio',
      });
    }
  });

// define the environment variables type
export type Env = z.infer<typeof envSchema>;

// validate the environment variables
export function validateEnv(input: Record<string, unknown>): Env {
  // Construct DATABASE_URL if not provided but individual components are
  if (
    !input.DATABASE_URL &&
    input.DB_USER &&
    input.DB_PASSWORD &&
    input.DB_HOST &&
    input.DB_PORT &&
    input.DB_NAME &&
    input.DB_SCHEMA
  ) {
    input.DATABASE_URL = `postgresql://${input.DB_USER as string}:${input.DB_PASSWORD as string}@${input.DB_HOST as string}:${input.DB_PORT as string}/${input.DB_NAME as string}?schema=${input.DB_SCHEMA as string}`;
  }

  // Construct REDIS_URL if not provided but individual components are
  if (
    !input.REDIS_URL &&
    input.REDIS_HOST &&
    input.REDIS_PORT &&
    input.REDIS_PASSWORD
  ) {
    input.REDIS_URL = `redis://${input.REDIS_PASSWORD as string}@${input.REDIS_HOST as string}:${input.REDIS_PORT as string}`;
  }

  // Parse and validate
  const parsed = envSchema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    // throw error to nestjs
    console.error('❌ Invalid environment variables:', issues);
    process.exit(1);
  }

  return parsed.data;
}
