# [Feature] FEAT-E06: Customer Account Management

## Goal

Cung cấp công cụ để người dùng cuối có thể quản lý thông tin cá nhân, cập nhật hồ sơ, thay đổi các thiết lập bảo mật và quản lý sự riêng tư của tài khoản. Đây là trung tâm để khách hàng cá nhân hóa trải nghiệm trên nền tảng thương mại điện tử.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khách hàng không thể cập nhật thông tin cá nhân │
│     - Sai số điện thoại hoặc email không thể tự sửa.            │
│     - Impact: Vấn đề giao hàng và liên lạc bị gián đoạn.        │
│                                                                │
│  ❌ Problem 2: Rủi ro bảo mật tài khoản                        │
│     - Không có khả năng tự đổi mật khẩu định kỳ.                │
│     - Impact: Dễ bị chiếm đoạt tài khoản, rò rỉ thông tin mua sắm.│
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E06                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Trang Profile CRUD chuyên nghiệp.              │
│  ✅ Solution 2: Change Password mechanism an toàn.             │
│  ✅ Solution 3: Hỗ trợ Avatar & Soft delete tài khoản.          │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Xem và cập nhật thông tin cơ bản (Họ tên, Email, SĐT).
  - Thay đổi mật khẩu (yêu cầu mật khẩu cũ).
  - Tải lên và xử lý ảnh đại diện (Avatar).
  - Xóa tài khoản (Soft delete - ẩn tài khoản nhưng giữ lại dữ liệu đơn hàng cho mục đích kế toán).
  - Quản lý các phiên đăng nhập (Session management cơ bản).

- **Không bao gồm:**
  - Quản lý 2FA (Phase 2).
  - Liên kết mạng xã hội mới (Thực hiện ở Foundation/Auth).

---

## Dependencies

- Depends on: Sprint 0 (Foundation/Auth).
- Blocks: Không có feature nào bị block trực tiếp, nhưng bổ trợ cho FEAT-E01 tới E05.

---

## Data Model

### User Extensions

```prisma
// Mở rộng từ model User trong Foundation
model User {
  id              String   @id @default(uuid())
  email           String   @unique
  password        String

  fullName        String?
  phoneNumber     String?
  avatarUrl       String?

  role            Role     @default(CUSTOMER)
  status          UserStatus @default(ACTIVE)

  lastLoginAt     DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?
}

enum UserStatus {
  ACTIVE
  SUSPENDED
  INACTIVE
}
```

---

## API Endpoints

### Profile Endpoints (Authenticated)

| Method | Endpoint                   | Mô tả                 | Auth   |
| ------ | -------------------------- | --------------------- | ------ |
| GET    | `/api/v1/profile`          | Lấy thông tin cá nhân | Bearer |
| PUT    | `/api/v1/profile`          | Cập nhật profile      | Bearer |
| PUT    | `/api/v1/profile/password` | Đổi mật khẩu          | Bearer |
| POST   | `/api/v1/profile/avatar`   | Tải lên avatar        | Bearer |
| DELETE | `/api/v1/profile`          | Yêu cầu xóa tài khoản | Bearer |

---

## Business Logic & User Flow

### Profile Update Flow

```mermaid
sequenceDiagram
    participant User
    participant BE as API Service
    participant S3 as Storage Service
    participant DB as Database

    User->>BE: PUT /profile {fullName, phoneNumber}
    BE->>DB: Update User record
    DB-->>BE: Success
    BE-->>User: HTTP 200 OK

    Note right of User: Khi cập nhật Avatar
    User->>BE: POST /profile/avatar (Multipart/form-data)
    BE->>S3: Upload Image
    S3-->>BE: image_url
    BE->>DB: Update avatarUrl field
    BE-->>User: HTTP 200 OK with new URL
```

---

## Validation Rules

### Security Rules

- **Password Rules:** Mật khẩu mới phải khác mật khẩu cũ, độ dài tối thiểu 8 ký tự, bao gồm chữ cái và số.
- **Email Uniqueness:** Nếu thay đổi email, phải kiểm tra email mới chưa tồn tại trong hệ thống.
- **Image Validation:** Avatar chỉ chấp nhận định dạng JPG/PNG, dung lượng không quá 2MB.

---

## Acceptance Criteria

- [ ] AC1: Người dùng có thể thay đổi họ tên và số điện thoại thành công.
- [ ] AC2: Mật khẩu được mã hóa (Bcrypt/Argon2) trước khi lưu vào DB.
- [ ] AC3: Ảnh đại diện hiển thị đúng sau khi tải lên.
- [ ] AC4: Khi chọn "Xóa tài khoản", user không thể đăng nhập nữa nhưng đơn hàng cũ vẫn tồn tại trong hệ thống.
- [ ] AC5: Toàn bộ form được validate kỹ lưỡng ở cả FE và BE.

---

## Labels

`feature` `account` `profile` `sprint-4` `backend` `frontend`

## Sprint

**Sprint 4** (Week 5)

## Estimated Effort

**20-30 hours**
