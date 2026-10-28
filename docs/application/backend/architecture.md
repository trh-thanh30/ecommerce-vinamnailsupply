# Cấu trúc thư mục & Architecture

## Cấu trúc tổng quan

```
apps/api/
├── src/
│   ├── main.ts                    ← Entry point
│   ├── app.module.ts              ← Root module
│   │
│   ├── config/                    ← Cấu hình tập trung
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── jwt.config.ts
│   │   ├── bull.config.ts
│   │   ├── email.config.ts
│   │   ├── jobs.config.ts
│   │   ├── rate-limit.config.ts
│   │   ├── env.validation.ts      ← Zod schema
│   │   └── index.ts
│   │
│   ├── common/                    ← Shared infrastructure
│   │   ├── decorators/            ← Custom decorators
│   │   ├── filters/               ← Exception filters
│   │   │   └── all-exceptions.filter.ts
│   │   ├── guards/                ← Auth & RBAC guards
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── roles.guard.ts
│   │   ├── helpers/               ← Utility functions
│   │   ├── interceptors/          ← Request/Response interceptors
│   │   │   ├── http-logger.interceptor.ts
│   │   │   └── response.interceptor.ts
│   │   ├── logger/                ← Winston logger module
│   │   ├── response/              ← Response DTOs & formats
│   │   └── types/                 ← Shared TypeScript types
│   │
│   ├── database/
│   │   ├── prisma/                ← Prisma service & module
│   │   └── redis/                 ← Redis service & module
│   │
│   ├── module/                    ← Business modules
│   │   ├── auth/                  ← Authentication
│   │   ├── email/                 ← Email service
│   │   ├── health/                ← Health checks
│   │   ├── jobs/                  ← Background jobs
│   │   ├── user/                  ← User management
│   │   └── verification/          ← Email verification
│   │
│   ├── shared/                    ← Shared module
│   └── workers/
│       └── email/                 ← Email BullMQ worker
│
├── prisma/
│   ├── schema.prisma              ← Database schema
│   └── seed.ts                    ← Seed data
│
├── scripts/                       ← Utility scripts
├── tests/                         ← E2E and integration tests
├── public/                        ← Static files (CSS)
├── logs/                          ← Log files (auto-created)
├── Dockerfile
├── nest-cli.json
├── tsconfig.json
└── package.json
```

---

## Module Design Pattern

Mỗi business module tuân theo cấu trúc NestJS chuẩn:

```
module/auth/
├── auth.module.ts                 ← Module declaration
├── controllers/
│   └── auth.controller.ts        ← HTTP endpoint handlers
├── services/
│   ├── auth.service.ts           ← Business logic
│   └── auth-token.service.ts     ← Token management
├── dto/
│   ├── login.dto.ts              ← Request DTOs
│   └── register.dto.ts
├── strategy/
│   ├── jwt.strategy.ts           ← Passport JWT strategy
│   └── jwt-refresh.strategy.ts
└── guards/
    └── jwt-refresh.guard.ts
```

### Quy tắc tổ chức module

Các thư mục phân loại file luôn dùng dạng số nhiều. Test phải nằm trong
`tests/`, không đặt cạnh implementation. Xem quy tắc đầy đủ tại
[`source-organization.md`](../source-organization.md).

| Thành phần     | Vai trò                                | Phụ thuộc cho phép             |
| -------------- | -------------------------------------- | ------------------------------ |
| **Controller** | Nhận HTTP request, trả response        | Service, DTO                   |
| **Service**    | Business logic                         | Repository, ORM, External APIs |
| **DTO**        | Định nghĩa shape của request/response  | class-validator decorators     |
| **Guard**      | Xác thực & phân quyền trước Controller | JwtService, ConfigService      |
| **Strategy**   | Logic xác thực (Passport)              | ConfigService                  |

---

## Common Layer

### Guards (Bảo vệ route)

```
common/guards/
├── jwt-auth.guard.ts     ← Xác thực JWT access token (global)
└── roles.guard.ts        ← Kiểm tra role/permission (global)
```

**`JwtAuthGuard`** — Guard toàn cục, tự động yêu cầu auth cho tất cả route. Dùng decorator `@Public()` để bỏ qua:

```typescript
import { Public } from 'common/decorators';

@Public()           // ← Route này không cần auth
@Get('health')
healthCheck() { ... }
```

**`RolesGuard`** — Kiểm tra role sau khi auth thành công:

```typescript
import { Roles } from 'common/decorators';

@Roles('admin', 'manager')
@Get('reports')
getReports() { ... }
```

### Interceptors

| Interceptor           | Chức năng                                                     |
| --------------------- | ------------------------------------------------------------- |
| `HttpLogInterceptor`  | Log method, URL, status code, response time cho mỗi request   |
| `ResponseInterceptor` | Wrap tất cả response thành format chuẩn `{ data, meta, ... }` |

### Filters

**`AllExceptionsFilter`** — Bắt tất cả uncaught exception và format thành JSON response chuẩn, bao gồm:

- HTTP exceptions (NestJS HttpException)
- Prisma exceptions (database errors)
- Validation errors
- Unhandled errors

### Decorators

```
common/decorators/
├── public.decorator.ts     ← @Public() — bỏ qua JWT auth
├── roles.decorator.ts      ← @Roles(...) — yêu cầu roles
├── current-user.decorator.ts ← @CurrentUser() — lấy user từ request
└── ...
```

---

## Config Module

Tất cả cấu hình được load qua **NestJS ConfigModule** với validation bằng **Zod**:

```typescript
// app.module.ts
ConfigModule.forRoot({
  isGlobal: true,       // ← Dùng được ở mọi module
  cache: true,          // ← Cache sau lần đọc đầu
  expandVariables: true,// ← Hỗ trợ ${VAR} trong .env
  validate: validateEnv,// ← Zod schema validation
  load: [appConfig, databaseConfig, jwtConfig, ...],
})
```

### Thứ tự load config

1. Đọc file `.env.{NODE_ENV}` từ root monorepo
2. Validate toàn bộ biến qua Zod schema
3. Nếu validation thất bại → in lỗi chi tiết và `process.exit(1)`
4. Inject vào từng module qua `@Inject(config.KEY)`

---

## Database Layer

```
database/
├── prisma/
│   ├── prisma.module.ts   ← Export PrismaService
│   └── prisma.service.ts  ← Kết nối & quản lý Prisma Client
└── redis/
    ├── redis.module.ts    ← Export RedisService
    └── redis.service.ts   ← Kết nối & wrapper ioredis
```

**PrismaModule** và **RedisModule** đều là global module — inject `PrismaService` / `RedisService` vào bất kỳ service nào mà không cần import module.

---

## Workers

```
workers/
└── email/
    ├── worker.main.ts     ← Entry point cho email worker process
    ├── email.processor.ts ← BullMQ job processor
    └── ...
```

Email worker chạy như **process riêng biệt** (không phải trong API server), kết nối vào cùng Redis queue và xử lý email jobs bất đồng bộ.

---

## Dependency Flow

```
HTTP Request
    → Controller (validate DTO)
        → Service (business logic)
            → PrismaService (database)
            → RedisService (cache)
            → EmailService (queue email job)
                → BullMQ Queue → Redis
                                    ↓
                             Email Worker Process
                                ← Redis Queue
                             → Nodemailer → SMTP
```

---

## Naming Conventions

| Loại file   | Convention         | Ví dụ                      |
| ----------- | ------------------ | -------------------------- |
| Module      | `*.module.ts`      | `auth.module.ts`           |
| Controller  | `*.controller.ts`  | `auth.controller.ts`       |
| Service     | `*.service.ts`     | `auth.service.ts`          |
| DTO         | `*.dto.ts`         | `login.dto.ts`             |
| Guard       | `*.guard.ts`       | `jwt-auth.guard.ts`        |
| Strategy    | `*.strategy.ts`    | `jwt.strategy.ts`          |
| Filter      | `*.filter.ts`      | `all-exceptions.filter.ts` |
| Interceptor | `*.interceptor.ts` | `response.interceptor.ts`  |
| Decorator   | `*.decorator.ts`   | `public.decorator.ts`      |
| Spec (test) | `*.spec.ts`        | `auth.service.spec.ts`     |

## TypeScript Path Aliases

Cấu hình trong `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "app/*": ["src/*"],
      "common/*": ["src/common/*"],
      "module/*": ["src/module/*"],
      "database/*": ["src/database/*"]
    }
  }
}
```

Import ví dụ:

```typescript
// Thay vì: import { PrismaService } from '../../../database/prisma/prisma.service'
import { PrismaService } from 'database/prisma/prisma.service';

// Thay vì: import { Public } from '../../common/decorators/public.decorator'
import { Public } from 'common/decorators';
```
