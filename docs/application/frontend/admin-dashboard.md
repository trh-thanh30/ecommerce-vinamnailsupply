# 🖥️ Admin Dashboard — Tài liệu kỹ thuật

Tài liệu này mô tả kiến trúc, cấu trúc thư mục, conventions và hướng dẫn phát triển cho ứng dụng Admin Dashboard.

- **URL dev**: `http://localhost:3002`
- **Framework**: Next.js 16 (App Router)
- **Package**: `@repo/admin`

---

## 📦 Tech Stack

| Thành phần     | Thư viện                | Phiên bản |
| -------------- | ----------------------- | --------- |
| Framework      | Next.js                 | 16.x      |
| UI Components  | shadcn/ui + Radix UI    | latest    |
| Styling        | Tailwind CSS v4         | 4.x       |
| Server State   | @tanstack/react-query   | 5.x       |
| Global State   | Jotai                   | 2.x       |
| Tables         | @tanstack/react-table   | 8.x       |
| Virtual Scroll | @tanstack/react-virtual | 3.x       |
| Forms          | react-hook-form + Zod   | 7.x + 4.x |
| HTTP Client    | Axios                   | 1.x       |
| Icons          | Lucide React            | latest    |
| Animations     | tw-animate-css          | latest    |

---

## 🗂️ Cấu trúc thư mục

```
apps/admin/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (font, providers, metadata)
│   ├── globals.css               # Tailwind v4 + shadcn CSS variables
│   ├── page.tsx                  # Trang chủ /
│   │
│   ├── (auth)/                   # Route group: không có layout chung
│   │   ├── login/page.tsx
│   │   └── forgot-password/page.tsx
│   │
│   ├── (dashboard)/              # Route group: có sidebar + header
│   │   ├── layout.tsx            # Dashboard layout
│   │   ├── dashboard/page.tsx    # /dashboard
│   │   ├── users/
│   │   │   ├── page.tsx          # /users — danh sách
│   │   │   └── [id]/page.tsx     # /users/:id — chi tiết
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   └── orders/
│   │       └── page.tsx
│   │
│   └── api/                      # Next.js Route Handlers (nếu cần)
│       └── ...
│
├── components/                   # UI Components
│   ├── ui/                       # shadcn/ui components (auto-generated)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   ├── layout/                   # Layout components
│   │   ├── sidebar.tsx
│   │   ├── header.tsx
│   │   └── breadcrumb.tsx
│   ├── data-table/               # Reusable table components
│   │   ├── data-table.tsx
│   │   ├── data-table-toolbar.tsx
│   │   └── data-table-pagination.tsx
│   └── shared/                   # Shared components
│       ├── confirm-dialog.tsx
│       ├── loading-spinner.tsx
│       └── error-boundary.tsx
│
├── features/                     # Feature modules (recommended)
│   ├── users/
│   │   ├── components/           # UI chỉ dùng trong feature này
│   │   ├── hooks/                # useUsers, useCreateUser, ...
│   │   ├── schemas/              # Zod schemas
│   │   └── types.ts
│   ├── products/
│   └── orders/
│
├── hooks/                        # Shared custom hooks
│   ├── use-debounce.ts
│   ├── use-disclosure.ts
│   └── use-pagination.ts
│
├── lib/                          # Utilities & config
│   ├── utils.ts                  # cn() helper (shadcn)
│   ├── axios.ts                  # Axios instance + interceptors
│   └── query-client.ts           # TanStack QueryClient config
│
├── services/                     # API service layer
│   ├── user.service.ts
│   ├── product.service.ts
│   └── order.service.ts
│
├── store/                        # Jotai atoms (global state)
│   ├── auth.atom.ts
│   ├── ui.atom.ts
│   └── index.ts
│
├── schemas/                      # Shared Zod schemas
│   ├── user.schema.ts
│   └── product.schema.ts
│
├── types/                        # TypeScript types
│   ├── api.types.ts
│   ├── user.types.ts
│   └── index.ts
│
├── public/                       # Static assets
├── components.json               # shadcn/ui config
├── next.config.js
├── postcss.config.mjs
├── tailwind.config (v4 — CSS only, không có file này)
└── tsconfig.json
```

---

## 🏗️ Kiến trúc

```
┌─────────────────────────────────────────────┐
│                   Page / Route               │
│         app/(dashboard)/users/page.tsx       │
└──────────────────────┬──────────────────────┘
                       │ uses
┌──────────────────────▼──────────────────────┐
│              Feature Components              │
│     features/users/components/UserList       │
└──────────────────────┬──────────────────────┘
                       │ calls
┌──────────────────────▼──────────────────────┐
│               Custom Hooks                   │
│    features/users/hooks/use-users.ts         │
│    (wraps TanStack Query + Jotai)            │
└──────────────────────┬──────────────────────┘
                       │ calls
┌──────────────────────▼──────────────────────┐
│               Service Layer                  │
│    services/user.service.ts                  │
│    (Axios calls to API)                      │
└──────────────────────┬──────────────────────┘
                       │ calls
┌──────────────────────▼──────────────────────┐
│             Backend API                      │
│    http://localhost:3000/api/v1              │
└─────────────────────────────────────────────┘
```

---

## 🚀 Khởi chạy

```bash
# Từ root monorepo
pnpm dev:admin            # Chạy admin trên port 3002
pnpm build:admin          # Build production
pnpm lint:admin           # Lint

# Hoặc từ apps/admin
npm run dev               # port 3002
npm run build
npm run lint
```

---

## 🔐 Authentication Flow

```
1. User truy cập /dashboard
2. Middleware kiểm tra cookie access_token
3. Nếu không có → redirect về /login
4. Login form gọi POST /api/v1/auth/login
5. API trả về access_token + refresh_token (cookie)
6. Axios interceptor tự gửi cookie với mọi request
7. Nếu 401 → interceptor tự refresh token
```

> [!NOTE]
> Token được lưu trong **httpOnly cookie** (server set), không dùng localStorage để tránh XSS.

---

## 📐 Conventions

### Đặt tên file

```
components/   → PascalCase   (UserTable.tsx, CreateUserDialog.tsx)
hooks/        → camelCase    (use-users.ts, use-debounce.ts)
services/     → kebab-case   (user.service.ts)
schemas/      → kebab-case   (user.schema.ts)
types/        → kebab-case   (user.types.ts)
pages (app/)  → kebab-case   (page.tsx, layout.tsx)
```

### Component pattern

```tsx
// ✅ Tốt — Server Component khi có thể
export default async function UsersPage() {
  const users = await getUsers(); // fetch trực tiếp trên server
  return <UserList initialData={users} />;
}

// ✅ Client Component chỉ khi cần interactivity
('use client');
export function UserTable({ initialData }: Props) {
  const { data } = useUsers({ initialData });
  return <DataTable data={data} />;
}
```

### API calls

```tsx
// ✅ Luôn dùng service layer
import { userService } from '@/services/user.service';

// ❌ Không gọi axios trực tiếp trong component
import axios from 'axios';
```

### State management rules

```
UI state (modal open, tab active)  → useState / Jotai atom
Server state (data từ API)         → TanStack Query
Form state                         → react-hook-form
Global auth/user state             → Jotai atom
```

---

## 🧩 Thêm shadcn/ui component

```bash
# Từ thư mục root
pnpm --filter @repo/admin dlx shadcn@latest add button
pnpm --filter @repo/admin dlx shadcn@latest add table
pnpm --filter @repo/admin dlx shadcn@latest add dialog
pnpm --filter @repo/admin dlx shadcn@latest add form
pnpm --filter @repo/admin dlx shadcn@latest add sidebar
pnpm --filter @repo/admin dlx shadcn@latest add data-table
```

Component sẽ được tạo tại `apps/admin/components/ui/`.

---

## 🔗 Environment Variables

```env
# .env.development (root)
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_ADMIN_URL=http://localhost:3002
```

Trong code:

```ts
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
```

---

## 📚 Tài liệu liên quan

| Tài liệu          | Link                                         |
| ----------------- | -------------------------------------------- |
| React Hooks       | [react-hooks.md](./react-hooks.md)           |
| TanStack Query    | [tanstack-query.md](./tanstack-query.md)     |
| TanStack Table    | [tanstack-table.md](./tanstack-table.md)     |
| TanStack Virtual  | [tanstack-virtual.md](./tanstack-virtual.md) |
| Tailwind CSS      | [tailwindcss.md](./tailwindcss.md)           |
| Axios & HTTP      | [axios.md](./axios.md)                       |
| Custom Hooks      | [custom-hooks.md](./custom-hooks.md)         |
| Form & Validation | [form-validation.md](./form-validation.md)   |
