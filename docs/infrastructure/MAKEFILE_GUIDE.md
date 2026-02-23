# Hướng Dẫn Sử Dụng Makefile

Tài liệu này cung cấp thông tin chi tiết về cách sử dụng `Makefile` của dự án để quản lý môi trường phát triển, các dịch vụ và cơ sở dữ liệu.

## Mục lục

1. [Thiết lập ban đầu](#thiết-lập-ban-đầu)
2. [Quy trình phát triển](#quy-trình-phát-triển)
3. [Triển khai sản xuất (Production)](#triển-khai-sản-xuất-production)
4. [Quản lý cơ sở dữ liệu](#quản-lý-cơ-sở-dữ-liệu)
5. [Tiện ích & Gỡ lỗi](#tiện-ích--gỡ-lỗi)
6. [Khắc phục sự cố & Yêu cầu](#khắc-phục-sự-cố--yêu-cầu)

---

## Thiết lập ban đầu

Trước khi chạy ứng dụng lần đầu tiên, bạn cần thiết lập môi trường.

### `make setup`

- **Mục đích**: Khởi tạo môi trường phát triển.
- **Hành động**:
  - Cài đặt tất cả các phụ thuộc (dependencies) của dự án.
  - Tạo Prisma client.
- **Yêu cầu**: Phụ thuộc vào file `apps/api/scripts/setup_dev_env.sh`.

### `make create-network`

- **Mục đích**: Tạo mạng Docker `app_network` được sử dụng bởi các dịch vụ.
- **Trường hợp sử dụng**: Chạy lệnh này một lần trước khi khởi động các dịch vụ Docker nếu mạng không được tạo tự động.

---

## Quy trình phát triển

### `make dev` (hoặc `make up`)

- **Mục đích**: Khởi động toàn bộ ứng dụng trong chế độ phát triển.
- **Hành động**: Chạy các container được định nghĩa trong `docker-compose.yml`.
- **Môi trường**: Sử dụng file `.env.development`.

### `make logs`

- **Mục đích**: Xem log của tất cả các container đang chạy.

### `make restart`

- **Mục đích**: Khởi động lại các container phát triển.

### `make build`

- **Mục đích**: Build lại các image Docker cho môi trường phát triển.

---

## Triển khai sản xuất (Production)

### `make prod`

- **Mục đích**: Khởi động ứng dụng trong chế độ sản xuất.
- **Hành động**: Chạy các container sử dụng `docker-compose.yml` và `docker-compose.prod.yml`.
- **Môi trường**: Sử dụng file `.env.prod`.

### `make build-prod`

- **Mục đích**: Build các image Docker sẵn sàng cho sản xuất.

---

## Quản lý cơ sở dữ liệu

### `make migrate`

- **Mục đích**: Chạy prisma migrate trong môi trường phát triển và tạo lại client.

### `make studio`

- **Mục đích**: Hướng dẫn cách truy cập Prisma Studio.
- **Truy cập**: Thường có sẵn tại `http://localhost:5554`.

### `make db-backup` / `make db-backup-prod`

- **Mục đích**: Tạo bản sao lưu SQL của cơ sở dữ liệu vào thư mục `backups/`. Dịch vụ đích là `db`.

### `make db-restore file=duong/dan/den/file/backup.sql`

- **Mục đích**: Khôi phục cơ sở dữ liệu từ một file SQL cụ thể.
- **Ví dụ**: `make db-restore file=backups/backup_20240101.sql`

---

## Tiện ích & Gỡ lỗi

### `make shell-backend` / `make shell-frontend`

- **Mục đích**: Mở một terminal tương tác bên trong container được chỉ định.

### `make clean`

- **Mục đích**: Dừng và xóa các container phát triển cùng với các volume (`-v`).

### `make rebuild`

- **Mục đích**: Thực hiện build lại sạch các image phát triển mà không sử dụng cache.

### `make help`

- **Mục đích**: Hiển thị tóm tắt tất cả các lệnh có sẵn trực tiếp trong terminal của bạn.

---

## Khắc phục sự cố & Yêu cầu

### Ngữ cảnh hạ tầng

> [!NOTE]
> Makefile hiện đã được cấu hình để phù hợp với cấu trúc dự án của bạn:
>
> - **File môi trường**: Sử dụng `.env.development` cho các lệnh dev.
> - **Tên dịch vụ**: Các thao tác cơ sở dữ liệu nhắm mục tiêu vào dịch vụ `db`.
> - **Script thiết lập**: Sử dụng `apps/api/scripts/setup_dev_env.sh`.

### Điều kiện tiên quyết

- Docker & Docker Compose
- Node.js & pnpm (để thiết lập cục bộ)
- Make (thường được cài đặt sẵn trên hầu hết các hệ thống Linux/macOS)
