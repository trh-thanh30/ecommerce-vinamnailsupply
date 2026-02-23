# Getting Started

## Yêu cầu hệ thống

| Phần mềm       | Version tối thiểu | Ghi chú                        |
| -------------- | ----------------- | ------------------------------ |
| **Node.js**    | >= 18.0.0         | Khuyến nghị 20 LTS             |
| **pnpm**       | >= 8.0.0          | Package manager của monorepo   |
| **PostgreSQL** | >= 14             | Primary database               |
| **Redis**      | >= 7.0            | Cache & job queue              |
| **Docker**     | >= 24             | Tùy chọn — dùng docker-compose |

---

## 1. Clone & Cài đặt

```bash
# Clone repository
git clone <repo-url>
cd ecommerce-base

# Cài đặt tất cả dependencies từ root
pnpm install
```

---

## 2. Cấu hình môi trường

Sao chép file environment mẫu và điền các giá trị:

```bash
cp .env.example .env.development
```

Chỉnh sửa `.env.development` với thông tin local của bạn (xem chi tiết tại [configuration.md](./configuration.md)):

```dotenv
# Cần thiết tối thiểu để chạy được
NODE_ENV=development
PORT=3000
APP_NAME=pos-api

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=pos_dev
DB_SCHEMA=public

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT Secrets (đổi thành chuỗi ngẫu nhiên an toàn)
JWT_ACCESS_SECRET=your-access-secret-change-me
JWT_REFRESH_SECRET=your-refresh-secret-change-me
JWT_SECRET=your-jwt-secret-change-me

# Email (dùng Mailtrap hoặc Gmail cho dev)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your-mailtrap-user
SMTP_PASS=your-mailtrap-pass
EMAIL_FROM=noreply@pos.local
```

---

## 3. Khởi động Database & Redis

### Option A: Dùng Docker Compose (khuyến nghị)

```bash
# Khởi động PostgreSQL và Redis
docker compose -f docker-compose.dev.yml up -d

# Kiểm tra container đang chạy
docker compose -f docker-compose.dev.yml ps
```

### Option B: Cài đặt thủ công

Đảm bảo PostgreSQL và Redis đang chạy trên máy local với các thông số đã cấu hình trong `.env.development`.

---

## 4. Khởi tạo Database

```bash
cd apps/api

# Tạo database schema (chạy migrations)
pnpm prisma:migrate

# Seed dữ liệu mẫu (tuỳ chọn)
pnpm db:seed:dev

# Xem dữ liệu qua Prisma Studio
pnpm prisma:studio
```

---

## 5. Chạy Development Server

```bash
# Từ thư mục apps/api
cd apps/api
pnpm start:dev

# Hoặc chạy song song API + Tailwind CSS watcher
pnpm dev:full
```

Server khởi động và in thông tin ra console:

```
🚀 Server [pos-api] running on http://localhost:3000
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 ENV          : development
🗄️  Database     : localhost:5432/pos_dev
⚡ Redis         : localhost:6379
🔐 JWT Access   : expires in 15m
📧 SMTP         : smtp.mailtrap.io:587
🌐 CORS         : http://localhost:3000,http://localhost:4200
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 6. Chạy Email Worker

Email được xử lý bởi một BullMQ worker riêng biệt:

```bash
# Development (với hot reload)
pnpm start:worker:email

# Production
pnpm start:worker:email:prod
```

---

## 7. Kiểm tra hoạt động

```bash
# Health check endpoint (không cần auth)
curl http://localhost:3000/health

# Response mẫu:
# {"status":"ok","info":{...},"error":{},"details":{...}}
```

---

## Scripts tham khảo

| Script                    | Mô tả                                   |
| ------------------------- | --------------------------------------- |
| `pnpm start:dev`          | Dev server với hot reload               |
| `pnpm start:debug`        | Dev server với debug mode               |
| `pnpm start:prod`         | Production server                       |
| `pnpm start:worker:email` | Email worker (dev)                      |
| `pnpm test`               | Chạy unit tests                         |
| `pnpm test:watch`         | Tests với watch mode                    |
| `pnpm test:cov`           | Tests với coverage report               |
| `pnpm test:e2e`           | End-to-end tests                        |
| `pnpm prisma:migrate`     | Chạy Prisma migrations (dev)            |
| `pnpm prisma:studio`      | Mở Prisma Studio                        |
| `pnpm prisma:generate`    | Regenerate Prisma Client                |
| `pnpm db:push:dev`        | Push schema trực tiếp (không migration) |
| `pnpm db:seed:dev`        | Seed dữ liệu mẫu                        |
| `pnpm lint`               | Lint & auto-fix                         |
| `pnpm format`             | Format code với Prettier                |
| `pnpm build`              | Build production bundle                 |

---

## Cấu trúc URL API

| Path              | Mô tả                                          |
| ----------------- | ---------------------------------------------- |
| `/health`         | Health check (không cần auth, không có prefix) |
| `/api/v1/auth/*`  | Authentication endpoints                       |
| `/api/v1/users/*` | User management                                |
| `/api/v1/...`     | Các domain endpoint khác                       |

---

## Debugging

```bash
# Chạy với Node.js debugger
pnpm start:debug

# Sau đó attach debugger trong VS Code:
# Run > "Attach to Node Process"
```

### Xem logs

```bash
# Logs được lưu tại apps/api/logs/
tail -f apps/api/logs/app-YYYY-MM-DD.log
```
