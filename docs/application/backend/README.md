# Backend Documentation

> API Server cho hệ thống POS multi-domain — được xây dựng trên **NestJS** với TypeScript-first architecture.

## Mục lục

| Tài liệu                                   | Mô tả                                 |
| ------------------------------------------ | ------------------------------------- |
| [overview.md](./overview.md)               | Tổng quan kiến trúc & tech stack      |
| [getting-started.md](./getting-started.md) | Hướng dẫn cài đặt & chạy local        |
| [configuration.md](./configuration.md)     | Biến môi trường & cấu hình            |
| [architecture.md](./architecture.md)       | Cấu trúc thư mục & module design      |
| [auth.md](./auth.md)                       | Hệ thống xác thực JWT                 |
| [database.md](./database.md)               | Database, Prisma ORM & Redis          |
| [jobs.md](./jobs.md)                       | Background jobs & scheduled tasks     |
| [logging.md](./logging.md)                 | Logging & monitoring                  |
| [api-conventions.md](./api-conventions.md) | Quy ước API response & error handling |

## Quick Start

```bash
# Cài đặt dependencies (từ root monorepo)
pnpm install

# Chạy development server
cd apps/api
pnpm start:dev

# Server khởi động tại: http://localhost:3000
# API prefix: /api/v1
# Health check: /health
```

## Tech Stack tóm tắt

| Layer         | Technology                          |
| ------------- | ----------------------------------- |
| Framework     | NestJS 11 + Express                 |
| Language      | TypeScript 5.7                      |
| ORM           | Prisma 7                            |
| Database      | PostgreSQL                          |
| Cache / Queue | Redis + BullMQ                      |
| Auth          | JWT (access + refresh tokens)       |
| Validation    | Zod + class-validator               |
| Email         | Nodemailer + Handlebars             |
| Logging       | Winston + winston-daily-rotate-file |
| Testing       | Jest                                |
