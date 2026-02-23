# Configuration

The `config` directory contains configuration modules and validation logic for environment variables.

## Files

- **[app.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/app.config.ts)**: General application settings (port, host, etc.).
- **[bull.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/bull.config.ts)**: Configuration for Bull (Redis-based queue).
- **[database.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/database.config.ts)**: Database connection settings.
- **[email.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/email.config.ts)**: SMTP and email provider settings.
- **[env.validation.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/env.validation.ts)**: Zod or Class-validator schema to validate environment variables on startup.
- **[jobs.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/jobs.config.ts)**: Specific configuration for background jobs.
- **[jwt.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/jwt.config.ts)**: JWT secret and expiration settings.
- **[rate-limit.config.ts](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/rate-limit.config.ts)**: Throttler settings for API rate limiting.

## Usage

Configuration values are accessed using the NestJS `ConfigService`.
