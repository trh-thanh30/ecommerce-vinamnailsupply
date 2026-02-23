# Tổng quan Backend

## Giới thiệu

Backend của hệ thống POS multi-domain được xây dựng bằng **NestJS** — một progressive Node.js framework có khả năng mô-đun hóa cao, phù hợp với kiến trúc domain-driven design (DDD). Hệ thống hỗ trợ nhiều loại hình kinh doanh (F&B restaurant, retail) với cơ chế multi-tenant tại tầng database.

## Tech Stack

### Core Framework

| Thành phần     | Version                        | Mô tả                         |
| -------------- | ------------------------------ | ----------------------------- |
| **NestJS**     | ^11.0.1                        | Progressive Node.js framework |
| **Express**    | (via @nestjs/platform-express) | HTTP adapter                  |
| **TypeScript** | ^5.7.3                         | Type-safe development         |
| **Node.js**    | >=18                           | Runtime environment           |

### Database & ORM

| Thành phần             | Version | Mô tả                             |
| ---------------------- | ------- | --------------------------------- |
| **Prisma**             | ^7.4.1  | Modern ORM với type-safety đầy đủ |
| **@prisma/adapter-pg** | ^7.4.1  | PostgreSQL driver adapter         |
| **PostgreSQL**         | >=14    | Primary relational database       |
| **pg**                 | ^8.18.0 | Node.js PostgreSQL client         |

### Cache & Queue

| Thành phần         | Version | Mô tả                            |
| ------------------ | ------- | -------------------------------- |
| **Redis**          | >=7     | In-memory cache & message broker |
| **ioredis**        | ^5.8.1  | Redis client cho Node.js         |
| **BullMQ**         | ^5.61.0 | Redis-based job queue            |
| **@nestjs/bullmq** | ^11.0.4 | NestJS integration cho BullMQ    |

### Authentication & Security

| Thành phần            | Version | Mô tả                               |
| --------------------- | ------- | ----------------------------------- |
| **jsonwebtoken**      | ^9.0.2  | JWT token generation & verification |
| **argon2**            | ^0.44.0 | Password hashing (primary)          |
| **bcryptjs**          | ^3.0.2  | Password hashing (fallback)         |
| **@nestjs/throttler** | ^6.4.0  | Rate limiting                       |

### Validation

| Thành phần            | Version | Mô tả                                   |
| --------------------- | ------- | --------------------------------------- |
| **Zod**               | ^4.1.5  | Environment variable schema validation  |
| **class-validator**   | ^0.14.2 | DTO validation qua decorators           |
| **class-transformer** | ^0.5.1  | Request/response payload transformation |

### Email

| Thành phần             | Version | Mô tả                              |
| ---------------------- | ------- | ---------------------------------- |
| **Nodemailer**         | ^6.10.1 | SMTP email sending                 |
| **Handlebars (hbs)**   | ^4.2.0  | Email template engine              |
| **express-handlebars** | ^8.0.3  | Handlebars integration cho Express |

### Logging & Monitoring

| Thành phần                    | Version | Mô tả                              |
| ----------------------------- | ------- | ---------------------------------- |
| **Winston**                   | ^3.17.0 | Structured logging                 |
| **winston-daily-rotate-file** | ^5.0.0  | Log file rotation                  |
| **signale**                   | ^1.4.0  | Developer-friendly console logging |

### Scheduling

| Thành phần           | Version | Mô tả                  |
| -------------------- | ------- | ---------------------- |
| **@nestjs/schedule** | ^6.0.0  | Cron job scheduling    |
| **cron**             | ^4.3.0  | Cron expression parser |

### Testing

| Thành phần          | Version | Mô tả                       |
| ------------------- | ------- | --------------------------- |
| **Jest**            | ^30.0.0 | Test framework              |
| **ts-jest**         | ^29.2.5 | TypeScript support cho Jest |
| **supertest**       | ^7.0.0  | HTTP integration testing    |
| **@nestjs/testing** | ^11.0.1 | NestJS testing utilities    |

### Build & Dev Tools

| Thành phần       | Version | Mô tả                            |
| ---------------- | ------- | -------------------------------- |
| **@nestjs/cli**  | ^11.0.0 | NestJS command line tools        |
| **tsc-alias**    | ^1.8.16 | TypeScript path alias resolution |
| **concurrently** | ^9.2.1  | Run multiple commands            |
| **dotenv-cli**   | ^10.0.0 | Load .env files cho npm scripts  |

---

## Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────┐
│                    Client Requests                       │
│              (Web App / Mobile App / CLI)                │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTP / REST
                          ▼
┌─────────────────────────────────────────────────────────┐
│                    NestJS API Server                     │
│                   (apps/api, port 3000)                  │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  ThrottlerGuard│ │ JwtAuthGuard │  │  RolesGuard  │  │
│  │ (Rate Limit) │  │    (Auth)    │  │    (RBAC)    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                         │
│  ┌─────────────────────────────────────────────────┐    │
│  │              Global Interceptors                 │    │
│  │         HttpLogInterceptor │ ResponseInterceptor │    │
│  └─────────────────────────────────────────────────┘    │
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │  Auth    │ │  Email   │ │  Jobs    │ │  Health  │  │
│  │  Module  │ │  Module  │ │  Module  │ │  Module  │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│                                                         │
│  ┌────────────┐  ┌────────────┐  ┌────────────────┐    │
│  │  Prisma    │  │   Redis    │  │  Logger        │    │
│  │  Module    │  │  Module    │  │  Module        │    │
│  └────────────┘  └────────────┘  └────────────────┘    │
└─────────────────────────────────────────────────────────┘
           │                      │
           ▼                      ▼
  ┌─────────────┐        ┌──────────────────┐
  │ PostgreSQL  │        │      Redis        │
  │  Database   │        │  (Cache + Queue)  │
  └─────────────┘        └──────────────────┘
                                  │
                                  ▼
                         ┌──────────────────┐
                         │   BullMQ Workers  │
                         │  (Email Worker)   │
                         └──────────────────┘
```

## Request Lifecycle

Mỗi HTTP request qua API server đi qua pipeline sau:

```
HTTP Request
     │
     ▼
[ThrottlerGuard]         ← Rate limiting (global)
     │
     ▼
[JwtAuthGuard]           ← Xác thực JWT token
     │
     ▼
[RolesGuard]             ← Kiểm tra phân quyền
     │
     ▼
[HttpLogInterceptor]     ← Log request metadata
     │
     ▼
[ValidationPipe]         ← Validate & transform DTO
     │
     ▼
[Controller Handler]     ← Business logic
     │
     ▼
[ResponseInterceptor]    ← Wrap response vào chuẩn format
     │
     ▼
[AllExceptionsFilter]    ← Bắt & format lỗi
     │
     ▼
HTTP Response
```

## Multi-Domain Support

Hệ thống thiết kế cho nhiều business domain (Restaurant / Retail) thông qua:

- **Tenant isolation** tại database level (mỗi tenant có `tenantId` riêng)
- **Domain-specific modules** được tổ chức trong `src/module/`
- **Shared infrastructure**: Auth, Email, Jobs, Health — dùng chung giữa các domain

## Monorepo Structure

```
ecommerce-base/                   ← TurboRepo root
├── apps/
│   ├── api/                      ← NestJS backend (tài liệu này)
│   ├── main/                     ← Frontend main app
│   └── admin/                    ← Admin dashboard
├── packages/
│   ├── shared/                   ← Shared utilities & types
│   ├── ui/                       ← Shared UI components
│   ├── eslint-config/            ← ESLint configuration
│   └── typescript-config/        ← TypeScript configuration
└── docs/                         ← Documentation
    └── application/
        └── backend/              ← Tài liệu bạn đang đọc
```
