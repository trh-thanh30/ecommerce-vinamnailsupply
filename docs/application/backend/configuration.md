# Cấu hình & Biến Môi Trường

File cấu hình chính: `.env.development` (development), `.env.production` (production), `.env.test` (testing).

Tất cả biến môi trường được validate bởi **Zod schema** tại [`src/config/env.validation.ts`](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/env.validation.ts) — server sẽ **không khởi động** nếu có biến nào không hợp lệ.

---

## Nhóm biến môi trường

### Application

| Biến       | Loại                            | Default             | Mô tả                          |
| ---------- | ------------------------------- | ------------------- | ------------------------------ |
| `NODE_ENV` | `development\|test\|production` | `development`       | Môi trường chạy                |
| `APP_NAME` | string                          | `nest-basic-prisma` | Tên ứng dụng (dùng trong logs) |
| `PORT`     | number (1–65535)                | `3000`              | Port HTTP server lắng nghe     |

### Database (PostgreSQL)

| Biến           | Loại   | Default              | Mô tả                                                                   |
| -------------- | ------ | -------------------- | ----------------------------------------------------------------------- |
| `DB_HOST`      | string | `localhost`          | PostgreSQL host                                                         |
| `DB_PORT`      | number | `5432`               | PostgreSQL port                                                         |
| `DB_USER`      | string | `postgres`           | Database user                                                           |
| `DB_PASSWORD`  | string | `postgres`           | Database password                                                       |
| `DB_NAME`      | string | `app`                | Tên database                                                            |
| `DB_SCHEMA`    | string | `public`             | PostgreSQL schema                                                       |
| `DATABASE_URL` | URL    | _(auto-constructed)_ | Connection string Prisma — tự tạo từ các biến DB\_\* nếu không khai báo |

> **Lưu ý**: Nếu không khai báo `DATABASE_URL`, hệ thống tự động tạo từ `DB_*` theo format:
>
> ```
> postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?schema={DB_SCHEMA}
> ```

### Redis

| Biến             | Loại   | Default              | Mô tả                                                         |
| ---------------- | ------ | -------------------- | ------------------------------------------------------------- |
| `REDIS_HOST`     | string | `localhost`          | Redis host                                                    |
| `REDIS_PORT`     | number | `6379`               | Redis port                                                    |
| `REDIS_PASSWORD` | string | `""`                 | Redis password (để trống nếu không có)                        |
| `REDIS_URL`      | URL    | _(auto-constructed)_ | Redis connection URL — tự tạo từ REDIS\_\* nếu không khai báo |

### JWT Authentication

| Biến                     | Loại   | Default      | Mô tả                        |
| ------------------------ | ------ | ------------ | ---------------------------- |
| `JWT_ACCESS_SECRET`      | string | **bắt buộc** | Secret key cho access token  |
| `JWT_REFRESH_SECRET`     | string | **bắt buộc** | Secret key cho refresh token |
| `JWT_ACCESS_EXPIRES_IN`  | string | `15m`        | Thời hạn access token        |
| `JWT_REFRESH_EXPIRES_IN` | string | `7d`         | Thời hạn refresh token       |
| `JWT_SECRET`             | string | **bắt buộc** | General JWT secret           |
| `JWT_EXPIRES_IN`         | string | `24h`        | General token expiration     |

> **Bảo mật**: Dùng chuỗi ngẫu nhiên mạnh (≥ 32 ký tự). Ví dụ tạo:
>
> ```bash
> openssl rand -base64 32
> ```

### Email (SMTP)

| Biến                   | Loại    | Default                      | Mô tả                                              |
| ---------------------- | ------- | ---------------------------- | -------------------------------------------------- |
| `SMTP_HOST`            | string  | `smtp.gmail.com`             | SMTP server host                                   |
| `SMTP_PORT`            | number  | `587`                        | SMTP port                                          |
| `SMTP_SECURE`          | boolean | `false`                      | Dùng TLS (true cho port 465)                       |
| `SMTP_USER`            | string  | **bắt buộc**                 | SMTP credential, không hiển thị công khai          |
| `SMTP_PASS`            | string  | **bắt buộc**                 | SMTP password                                      |
| `EMAIL_FROM`           | string  | **bắt buộc**                 | Địa chỉ người gửi; không fallback sang `SMTP_USER` |
| `EMAIL_TEMPLATES_PATH` | string  | `src/module/email/templates` | Đường dẫn template Handlebars                      |

### File Upload

| Biến            | Loại   | Default    | Mô tả                                           |
| --------------- | ------ | ---------- | ----------------------------------------------- |
| `MAX_FILE_SIZE` | number | `10485760` | Giới hạn kích thước file (bytes, default: 10MB) |

### Logging

| Biến                 | Loại   | Default | Mô tả                                   |
| -------------------- | ------ | ------- | --------------------------------------- |
| `LOG_LEVEL`          | string | `info`  | Level: `error`, `warn`, `info`, `debug` |
| `LOG_FILE_MAX_SIZE`  | string | `10m`   | Kích thước tối đa mỗi log file          |
| `LOG_FILE_MAX_FILES` | number | `5`     | Số lượng file log giữ lại               |

### Rate Limiting

| Biến                           | Loại   | Default | Mô tả                                                             |
| ------------------------------ | ------ | ------- | ----------------------------------------------------------------- |
| `RATE_LIMIT_TTL`               | number | `60`    | Thời gian window (giây)                                           |
| `RATE_LIMIT_MAX`               | number | `100`   | Số request tối đa trong window                                    |
| `ADMIN_LOGIN_RATE_LIMIT_MAX`   | number | `5`     | Số lần thử admin login trong một window                           |
| `ADMIN_LOGIN_RATE_LIMIT_TTL`   | number | `60`    | Window admin login (giây)                                         |
| `ADMIN_LOGIN_BLOCK_DURATION`   | number | `300`   | Cooldown admin login khi vượt giới hạn (giây)                     |
| `AUTH_RECOVERY_RATE_LIMIT_MAX` | number | `3`     | Số request recovery trong một window                              |
| `AUTH_RECOVERY_RATE_LIMIT_TTL` | number | `900`   | Window recovery (giây)                                            |
| `AUTH_RECOVERY_BLOCK_DURATION` | number | `900`   | Cooldown recovery khi vượt giới hạn (giây)                        |
| `TRUSTED_PROXY_CIDRS`          | string | —       | Danh sách IP/CIDR proxy/CDN được tin cậy, phân tách bằng dấu phẩy |

Khi `TRUSTED_PROXY_CIDRS` không được cấu hình, API bỏ qua forwarded client IP.
Production phải liệt kê đầy đủ proxy nội bộ và CIDR của CDN trong request path.
Không sử dụng `true`, số hop, `0.0.0.0/0` hoặc `::/0` vì client có thể giả IP để
né rate limit.

### CORS

| Biến           | Loại   | Default                                       | Mô tả                                                |
| -------------- | ------ | --------------------------------------------- | ---------------------------------------------------- |
| `CORS_ORIGINS` | string | `http://localhost:3000,http://localhost:4200` | Danh sách origins được phép, phân cách bằng dấu phẩy |

### Security

| Biến            | Loại          | Default | Mô tả               |
| --------------- | ------------- | ------- | ------------------- |
| `BCRYPT_ROUNDS` | number (1–20) | `12`    | Số vòng hash bcrypt |

### Jobs & Scheduling

| Biến           | Loại   | Default            | Mô tả                  |
| -------------- | ------ | ------------------ | ---------------------- |
| `TZ`           | string | `Asia/Ho_Chi_Minh` | Timezone cho cron jobs |
| `EXAMPLE_CRON` | string | `0 2 * * *`        | Cron expression mẫu    |

### Health Check

| Biến                       | Loại    | Default | Mô tả                          |
| -------------------------- | ------- | ------- | ------------------------------ |
| `HEALTH_ENDPOINTS_ENABLED` | boolean | `false` | Bật/tắt health check endpoints |

### Monitoring (tuỳ chọn)

| Biến                 | Loại    | Default | Mô tả                  |
| -------------------- | ------- | ------- | ---------------------- |
| `PROMETHEUS_ENABLED` | boolean | `false` | Bật Prometheus metrics |
| `METRICS_PORT`       | number  | `9090`  | Port metrics server    |

---

## Cấu hình Module

Mỗi nhóm cấu hình có file riêng trong [`src/config/`](file:///home/trh_thanh30/Documents/ecommerce-base/apps/api/src/config/):

| File                   | Namespace   | Mô tả                           |
| ---------------------- | ----------- | ------------------------------- |
| `app.config.ts`        | `app`       | Application config (port, name) |
| `database.config.ts`   | `database`  | Database connection             |
| `jwt.config.ts`        | `jwt`       | JWT secrets & expiry            |
| `bull.config.ts`       | `bull`      | BullMQ / Redis queue            |
| `email.config.ts`      | `email`     | SMTP configuration              |
| `jobs.config.ts`       | `jobs`      | Scheduled jobs                  |
| `rate-limit.config.ts` | `throttler` | Rate limiting                   |
| `env.validation.ts`    | —           | Zod schema validation           |

### Cách truy cập config trong service

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { Inject } from '@nestjs/common';
import { jwtConfig } from 'app/config';

@Injectable()
export class AuthService {
  constructor(
    @Inject(jwtConfig.KEY)
    private readonly jwt: ConfigType<typeof jwtConfig>,
  ) {}

  getAccessSecret() {
    return this.jwt.accessSecret; // type-safe!
  }
}
```

---

## File `.env.example`

Xem file mẫu đầy đủ tại: [.env.example](file:///home/trh_thanh30/Documents/ecommerce-base/.env.example)

> **Quan trọng**: Không commit `.env.development` hay `.env.production` lên git. Chỉ commit `.env.example`.
