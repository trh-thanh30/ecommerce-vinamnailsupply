# 🛠️ Hướng Dẫn Sử Dụng Makefile

Tài liệu này mô tả tất cả các lệnh `make` có sẵn trong monorepo.

> [!TIP]
> Chạy `make help` bất cứ lúc nào để xem danh sách nhanh trong terminal.

---

## Mục lục

1. [Điều kiện tiên quyết](#điều-kiện-tiên-quyết)
2. [Khởi chạy nhanh](#khởi-chạy-nhanh)
3. [Lệnh ứng dụng](#lệnh-ứng-dụng)
4. [Lệnh Redis](#lệnh-redis)
5. [Lệnh Docker](#lệnh-docker)
6. [Triển khai production](#triển-khai-production)
7. [Quản lý cơ sở dữ liệu](#quản-lý-cơ-sở-dữ-liệu)
8. [Lệnh kết hợp & tái tạo môi trường](#lệnh-kết-hợp--tái-tạo-môi-trường)

---

## Điều kiện tiên quyết

- **Docker** & **Docker Compose** v2+
- **Node.js** ≥ 18 & **pnpm** 9+
- **Make** (thường có sẵn trên Linux/macOS)

---

## Khởi chạy nhanh

```bash
# Cách 1: Tự động pull images + start DB/Redis + chạy API (từ root)
make dev-be

# Cách 2: Thủ công
make docker-dev-up    # Start DB + Redis
make dev              # Chạy API
```

---

## Lệnh ứng dụng

| Lệnh              | Mô tả                                                    |
| ----------------- | -------------------------------------------------------- |
| `make dev`        | Chạy API ở chế độ watch (dev)                            |
| `make dev-be`     | **Auto pull images** → Start Postgres + Redis → Chạy API |
| `make debug`      | Chạy API ở chế độ debug                                  |
| `make prod`       | Chạy API ở chế độ production                             |
| `make build`      | Build API                                                |
| `make format`     | Format code                                              |
| `make lint`       | Lint và auto-fix code                                    |
| `make test`       | Chạy unit tests                                          |
| `make test-watch` | Chạy tests ở watch mode                                  |
| `make test-cov`   | Chạy tests với coverage report                           |
| `make test-e2e`   | Chạy e2e tests                                           |

---

## Lệnh Redis

| Lệnh               | Mô tả                                |
| ------------------ | ------------------------------------ |
| `make redis-up`    | Start Redis container                |
| `make redis-down`  | Dừng Redis container                 |
| `make redis-cli`   | Kết nối Redis CLI (với password)     |
| `make redis-flush` | Xóa toàn bộ Redis keys (có xác nhận) |
| `make redis-logs`  | Xem logs Redis realtime              |

---

## Lệnh Docker

| Lệnh                         | Mô tả                                        |
| ---------------------------- | -------------------------------------------- |
| `make docker-dev-up`         | Start tất cả dev services (DB + Redis + API) |
| `make docker-dev-down`       | Dừng tất cả dev services                     |
| `make docker-prod-up`        | Start services production                    |
| `make docker-prod-down`      | Dừng services production                     |
| `make docker-build`          | Build Docker image production                |
| `make docker-build-no-cache` | Build Docker image (không dùng cache)        |
| `make docker-logs`           | Xem logs tất cả containers                   |
| `make docker-logs-app`       | Xem logs container API                       |
| `make docker-logs-db`        | Xem logs container PostgreSQL                |
| `make docker-ps`             | Xem trạng thái containers                    |
| `make docker-shell`          | Mở shell trong container API                 |
| `make docker-clean`          | Dọn sạch tài nguyên Docker                   |
| `make docker-clean-project`  | Xóa tất cả Docker resources của project      |

---

## Triển khai production

| Lệnh                       | Mô tả                              |
| -------------------------- | ---------------------------------- |
| `make deploy-prod`         | Build + up + migrate (full deploy) |
| `make deploy-prod-restart` | Restart services production        |
| `make deploy-prod-migrate` | Chạy database migrations           |
| `make deploy-prod-seed`    | Seed database production           |

---

## Quản lý cơ sở dữ liệu

| Lệnh                  | Mô tả                                 |
| --------------------- | ------------------------------------- |
| `make db-migrate`     | Chạy Prisma migrate (dev)             |
| `make db-studio`      | Mở Prisma Studio tại `localhost:5556` |
| `make db-push-dev`    | Push schema lên DB dev                |
| `make db-push-test`   | Push schema lên DB test               |
| `make db-push-prod`   | Push schema lên DB production         |
| `make db-seed-dev`    | Seed DB dev                           |
| `make db-seed-test`   | Seed DB test                          |
| `make db-seed-prod`   | Seed DB production                    |
| `make db-reset-dev`   | Reset DB dev (xóa + tạo lại)          |
| `make db-reset-force` | Reset DB dev (force, không xác nhận)  |

---

## Lệnh kết hợp & tái tạo môi trường

| Lệnh                    | Mô tả                                                     |
| ----------------------- | --------------------------------------------------------- |
| `make recreate-dev`     | Xóa sạch + tạo lại môi trường dev                         |
| `make recreate-prod`    | Xóa sạch + tạo lại môi trường production (⚠️ có xác nhận) |
| `make recreate-db-dev`  | Xóa + tạo lại DB dev                                      |
| `make recreate-db-prod` | Xóa + tạo lại DB production (⚠️ có xác nhận)              |

---

## Cấu hình môi trường

> [!NOTE]
>
> - **Dev**: sử dụng `.env.development` ở thư mục root
> - **Production**: sử dụng `.env.production` ở thư mục root
> - **Ports**: API `3000` · DB `5554` · Redis `6379` · Prisma Studio `5556`
> - **Frontend**: Storefront `3001` · Admin `3002`
