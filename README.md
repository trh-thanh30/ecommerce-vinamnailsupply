# Ecommerce Base

Monorepo cho hệ thống Ecommerce — bao gồm Backend API, Storefront, và Admin Dashboard.

## Tech Stack

### Apps

- **Backend** (`apps/api`): NestJS, Prisma, PostgreSQL, Redis, BullMQ
- **Storefront** (`apps/main`): Next.js 16, React 19 — Giao diện mua sắm khách hàng
- **Admin Dashboard** (`apps/admin`): Next.js 16, React 19, TailwindCSS 4, Shadcn UI — Quản trị hệ thống

### Shared Packages

- **@repo/ui**: Shared UI Components (Shadcn UI)
- **@repo/shared**: Shared types, utilities & constants
- **@repo/eslint-config**: Shared ESLint Configuration
- **@repo/typescript-config**: Shared TypeScript Configuration

### DevOps

- Turborepo (Monorepo orchestration)
- pnpm (Package management)
- Docker Compose (Multi-environment)
- Make (Command shortcuts)
- Husky + lint-staged + Commitlint (Git hooks & commit convention)

## Project Structure

```
ecommerce-base/
├── apps/
│   ├── api/            # @repo/api — NestJS Backend (port 3000)
│   ├── main/           # @repo/main — Next.js Storefront (port 3001)
│   └── admin/          # @repo/admin — Next.js Admin Dashboard (port 3002)
├── packages/
│   ├── ui/             # @repo/ui — Shared UI Components
│   ├── shared/         # @repo/shared — Shared types & utilities
│   ├── eslint-config/  # @repo/eslint-config
│   └── typescript-config/ # @repo/typescript-config
├── docs/               # Documentation & Guidelines
│   ├── application/    # Application docs (API, features)
│   ├── infrastructure/ # Infrastructure & DevOps docs
│   └── pattern/        # Architecture & design patterns
├── .github/
│   ├── workflows/      # CI/CD Pipelines (ci, cd-staging, cd-production, docker-build)
│   └── docs/           # GitHub-related documentation
├── docker-compose.dev.yml   # Development Docker Compose
├── docker-compose.deploy.yml # Production Docker Compose (Docker Hub images)
├── pnpm-workspace.yaml      # Workspace config
└── turbo.json               # Turborepo pipeline
```

## Getting Started

### Prerequisites

- Node.js ≥ 18
- pnpm ≥ 9
- Docker & Docker Compose
- Make (optional, but recommended)

### Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/trh-thanh30/ecommerce-base.git
   cd ecommerce-base
   ```

2. **Environment Setup**

   ```bash
   cp .env.example .env.development
   # Chỉnh sửa file .env.development theo môi trường của bạn
   ```

3. **Install Dependencies**

   ```bash
   pnpm install
   ```

4. **Database Setup**

   ```bash
   # Chạy migration và tạo Prisma client
   pnpm prisma:migrate
   pnpm prisma:generate
   ```

5. **Start Application**

   ```bash
   # Toàn bộ stack (API + Storefront + Admin)
   pnpm dev

   # Hoặc từng app riêng lẻ
   pnpm run dev:api      # API (port 3000)
   pnpm run dev:client:shope    # Storefront (port 3001)
   pnpm run dev:client:admin   # Admin Dashboard (port 3002)
   ```

6. **Access**
   - Storefront: http://localhost:3001
   - Admin Dashboard: http://localhost:3002
   - Backend API: http://localhost:3000

## Command Reference

### Root Scripts

| Command                     | Description                        |
| :-------------------------- | :--------------------------------- |
| `pnpm run dev`              | Start all apps in development mode |
| `pnpm run build`            | Build all apps                     |
| `pnpm run lint`             | Lint all apps                      |
| `pnpm run format`           | Format all files with Prettier     |
| `pnpm run check-types`      | Type-check all apps                |
| `pnpm run dev:api`          | Start Backend API only             |
| `pnpm run dev:client:shop`  | Start Storefront only              |
| `pnpm run dev:client:admin` | Start Admin Dashboard only         |
| `pnpm run test:be`          | Run backend unit tests             |
| `pnpm run test:be:cov`      | Run backend tests with coverage    |
| `pnpm run benchmark:smoke`  | Run k6 smoke test against API      |
| `pnpm run benchmark:load`   | Run k6 load test against API       |
| `pnpm run prisma:migrate`   | Run database migrations (dev)      |
| `pnpm run prisma:generate`  | Generate Prisma client             |
| `pnpm run prisma:studio`    | Open Prisma Studio                 |

### Makefile Commands

| Command              | Description                     |
| :------------------- | :------------------------------ |
| `make dev`           | Start development environment   |
| `make prod`          | Start production environment    |
| `make down`          | Stop development containers     |
| `make down-prod`     | Stop production containers      |
| `make build`         | Rebuild development images      |
| `make build-prod`    | Rebuild production images       |
| `make logs`          | View logs                       |
| `make shell-backend` | Open shell in Backend container |

### Turborepo Commands

```bash
# Build specific app
turbo run build --filter=@repo/admin

# Run dev for specific app
turbo run dev --filter=@repo/main

# Lint all
turbo run lint
```

## Git Conventions

Project sử dụng **Conventional Commits** (enforced bởi commitlint + husky).

```
<type>: <subject>
```

| Type       | Mô tả                |
| :--------- | :------------------- |
| `feat`     | Tính năng mới        |
| `fix`      | Sửa bug              |
| `docs`     | Thay đổi tài liệu    |
| `refactor` | Refactor code        |
| `test`     | Thêm / cập nhật test |
| `ci`       | Thay đổi CI/CD       |
| `chore`    | Công việc bảo trì    |

**Ví dụ:**

```bash
git commit -m "feat: add product search API"
git commit -m "fix: correct cart total calculation"
git commit -m "docs: update API authentication guide"
```

## CI/CD Pipelines

| Workflow            | Trigger                        | Mô tả                                                                                |
| :------------------ | :----------------------------- | :----------------------------------------------------------------------------------- |
| `ci.yml`            | Push / PR                      | Lint, type-check, test, security scan; queue CD after successful protected-branch CI |
| `cd-staging.yml`    | Push to `develop`              | Deploy to Staging                                                                    |
| `cd-production.yml` | Called by CI / manual dispatch | Build, scan, promote, and deploy images after CI; manual dispatch is an override     |
| `docker-build.yml`  | Reusable                       | Build & push Docker image                                                            |

## Documentation

Tài liệu chi tiết trong thư mục `docs/`:

- [Load Testing với k6](./benchmarks/k6/README.md) — Benchmark smoke/load/stress/spike cho Backend API
- [Infrastructure Guide](./docs/infrastructure/MAKEFILE_GUIDE.md) — Makefile & DevOps
- [Application Docs](./docs/application/) — API & feature documentation
- [Architecture Patterns](./docs/pattern/) — Design patterns & best practices

## Package Details

### @repo/ui

Shared UI component library based on Shadcn UI, dùng chung cho `main` và `admin`.

```tsx
import { Button, Card, Dialog } from '@repo/ui';
```

### @repo/shared

Shared types, constants và utilities dùng chung giữa backend và frontend.

```tsx
import { UserRole, ApiResponse } from '@repo/shared';
```
