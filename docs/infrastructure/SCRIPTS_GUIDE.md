# 📦 Scripts Guide — Root `package.json`

Tài liệu này mô tả tất cả scripts có sẵn trong file `package.json` ở thư mục gốc của monorepo.

> [!TIP]
> Chạy mọi lệnh từ **thư mục gốc** `ecommerce-base/` bằng `pnpm <script>`.

---

## 🌐 Turbo (All Apps)

| Script             | Mô tả                                                   |
| ------------------ | ------------------------------------------------------- |
| `pnpm dev`         | Chạy **tất cả** apps ở chế độ dev (song song qua Turbo) |
| `pnpm build`       | Build toàn bộ monorepo                                  |
| `pnpm lint`        | Lint toàn bộ monorepo                                   |
| `pnpm format`      | Format `.ts`, `.tsx`, `.md` toàn bộ                     |
| `pnpm check-types` | Kiểm tra TypeScript types toàn bộ                       |

---

## 🔧 Backend (API — `apps/api`)

Chạy trên cổng **3000**. Sử dụng NestJS + Prisma + Redis + BullMQ.

| Script          | Mô tả                               |
| --------------- | ----------------------------------- |
| `pnpm dev:be`   | Chạy API ở watch mode (dev)         |
| `pnpm build:be` | Build API cho production            |
| `pnpm lint:be`  | Lint và auto-fix code trong API     |
| `pnpm start:be` | Chạy API production (sau khi build) |

---

## 🛍️ Frontend Main — Storefront (`apps/main`)

Chạy trên cổng **3001**. Sử dụng Next.js 16.

| Script            | Mô tả                                  |
| ----------------- | -------------------------------------- |
| `pnpm dev:main`   | Chạy Storefront ở dev mode (port 3001) |
| `pnpm build:main` | Build Storefront                       |
| `pnpm lint:main`  | Lint Storefront                        |
| `pnpm start:main` | Chạy Storefront production             |

---

## 🖥️ Frontend Admin — Dashboard (`apps/admin`)

Chạy trên cổng **3002**. Sử dụng Next.js 16 + shadcn/ui + Tailwind CSS v4.

| Script             | Mô tả                                       |
| ------------------ | ------------------------------------------- |
| `pnpm dev:admin`   | Chạy Admin Dashboard ở dev mode (port 3002) |
| `pnpm build:admin` | Build Admin Dashboard                       |
| `pnpm lint:admin`  | Lint Admin Dashboard                        |
| `pnpm start:admin` | Chạy Admin production                       |

---

## 🔗 Combined Scripts

| Script            | Mô tả                                        |
| ----------------- | -------------------------------------------- |
| `pnpm dev:fe`     | Chạy cả `main` + `admin` cùng lúc qua Turbo  |
| `pnpm build:all`  | Build toàn bộ (API + main + admin)           |
| `pnpm lint:all`   | Lint toàn bộ (API + main + admin)            |
| `pnpm format:all` | Format `.ts`, `.tsx`, `.json`, `.md` toàn bộ |

---

## 🧪 Test (Backend)

| Script               | Mô tả                              |
| -------------------- | ---------------------------------- |
| `pnpm test:be`       | Chạy unit tests cho API            |
| `pnpm test:be:watch` | TDD mode — tự reload khi sửa code  |
| `pnpm test:be:cov`   | Chạy tests + xuất báo cáo coverage |
| `pnpm test:be:e2e`   | Chạy end-to-end tests              |
| `pnpm test:be:debug` | Chạy tests với Node.js debugger    |
| `pnpm test:all`      | Chạy tất cả tests trong monorepo   |

---

## 📌 Port Reference

| App               | Port   |
| ----------------- | ------ |
| Backend API       | `3000` |
| Storefront (main) | `3001` |
| Admin Dashboard   | `3002` |
| PostgreSQL        | `5554` |
| Redis             | `6379` |
| Prisma Studio     | `5556` |
