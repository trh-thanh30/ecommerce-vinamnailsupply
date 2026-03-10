# [Feature] FEAT-E00: Authentication & Authorization

## Goal

Xây dựng hệ thống xác thực và phân quyền toàn diện cho nền tảng thương mại điện tử. Hệ thống cho phép người dùng đăng ký, đăng nhập an toàn (cho cả khách hàng và quản trị viên), quản lý phiên làm việc qua JWT và bảo mật thông tin qua mã hóa mật khẩu. Feature hoàn thành thì toàn bộ hệ thống có thể định danh người dùng và kiểm soát truy cập dựa trên vai trò.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Truy cập trái phép                              │
│     - Người dùng không xác định có thể vào admin dashboard.      │
│     - Impact: Rò rỉ dữ liệu nhạy cảm, mất an toàn hệ thống.     │
│                                                                │
│  ❌ Problem 2: Không định danh được khách hàng                 │
│     - Khó khăn trong việc quản lý giỏ hàng và đơn hàng cá nhân.  │
│     - Impact: Trải nghiệm mua sắm kém, không lọc được dữ liệu.   │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E00                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: JWT-based Auth (Access & Refresh tokens).       │
│  ✅ Solution 2: Mã hóa mật khẩu an toàn với Bcrypt.             │
│  ✅ Solution 3: Phân quyền RBAC (ADMIN, STAFF, USER).           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Đăng ký tài khoản (Register) với xác minh email.
  - Đăng nhập (Login) cho Customer và Admin (Tách biệt logic hoặc API).
  - Quản lý phiên làm việc (Refresh Token qua HTTP-only cookie).
  - Đăng xuất (Logout) và xóa refresh token.
  - Quên mật khẩu & Đặt lại mật khẩu (Forgot/Reset Password).
  - Middleware/Guards kiểm soát truy cập trang (Protected Routes).

- **Không bao gồm:**
  - Đăng nhập qua mạng xã hội (Google, Facebook) - Dự kiến Phase 2.
  - Xác thực 2 yếu tố (2FA) - Dự kiến Phase 2.

---

## Dependencies

- Depends on: PostgreSQL (Database), NestJS Foundation.
- Blocks: FEAT-E01 to FEAT-E13 (tất cả các module yêu cầu định danh).

---

## Data Model

### User Schema

```prisma
model User {
  id            String      @id @default(uuid()) @db.Uuid
  email         String      @unique  /// Email đăng nhập
  password      String               /// Mật khẩu hash (bcrypt)
  username      String      @unique  /// Tên đăng nhập
  full_name     String?              /// Họ và tên
  phone         String?     @unique  /// Số điện thoại
  role          user_role   @default(USER)   /// Vai trò: ADMIN, STAFF, USER
  status        user_status @default(ACTIVE) /// Trạng thái account
  is_verified   Boolean     @default(false)  /// Đã verify email
  refresh_token String?              /// Token dùng để làm mới access token
  created_at    DateTime    @default(now())
  updated_at    DateTime    @updatedAt
}

enum user_role {
  ADMIN
  STAFF
  USER
}

enum user_status {
  ACTIVE
  INACTIVE
  SUSPENDED
}
```

**Giải thích model:**

- `refresh_token`: Được lưu để hỗ trợ phiên đăng nhập lâu dài và cho phép invalidate từ phía server.
- `role`: Trường quan trọng nhất để phân quyền truy cập Admin Dashboard vs Client Main.
- `status`: Cho phép khóa tài khoản tạm thời hoặc vĩnh viễn.

---

## API Endpoints

### Public Endpoints (Authentication)

| Method | Endpoint                       | Mô tả                  | Auth            |
| ------ | ------------------------------ | ---------------------- | --------------- |
| POST   | `/api/v1/auth/register`        | Đăng ký tài khoản mới  | Public          |
| POST   | `/api/v1/auth/login`           | Đăng nhập (Customer)   | Public          |
| POST   | `/api/v1/auth/refresh`         | Làm mới Access Token   | Public (Cookie) |
| POST   | `/api/v1/auth/verify`          | Xác minh email code    | Public          |
| POST   | `/api/v1/auth/forgot-password` | Yêu cầu reset mật khẩu | Public          |
| POST   | `/api/v1/auth/reset-password`  | Cập nhật mật khẩu mới  | Public          |

### Private Endpoints

| Method | Endpoint              | Mô tả                   | Auth   |
| ------ | --------------------- | ----------------------- | ------ |
| POST   | `/api/v1/auth/logout` | Đăng xuất khỏi hệ thống | Bearer |

### Example Request/Response

```json
// POST /api/v1/auth/login
Request:
{
  "email": "customer@example.com",
  "password": "password123"
}

Response 200:
{
  "success": true,
  "message": "Login successful",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "user": {
      "id": "uuid-123",
      "email": "customer@example.com",
      "username": "customer",
      "role": "USER"
    }
  }
}
// Set-Cookie: refresh_token=...; HttpOnly; Secure; SameSite=Lax
```

---

## Business Logic & User Flow

### Login Flow (with Refresh Token)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend (Next.js)
    participant BE as Backend (NestJS)
    participant DB as PostgreSQL

    User->>FE: Nhập email/password
    FE->>BE: POST /api/v1/auth/login
    BE->>DB: Query User by Email
    DB-->>BE: User Data (Hashed Pwd)
    BE->>BE: Verify Password (Bcrypt)

    alt Hợp lệ
        BE->>BE: Generate Access & Refresh Tokens
        BE->>DB: Update user.refresh_token
        BE-->>FE: Return Access Token + Refresh Token (Cookie)
        FE->>FE: Save user state in Context/Auth Store
        FE-->>User: Chuyển hướng tới Dashboard/Home
    else Không hợp lệ
        BE-->>FE: Return 401 Unauthorized
        FE-->>User: Hiển thị lỗi "Sai thông tin"
    end
```

**Giải thích:**

- Access Token được lưu trong bộ nhớ (JS memory) hoặc local state để sử dụng cho các API call.
- Refresh Token được lưu trong **HTTP-only Cookie** để tăng tính bảo mật chống XSS.
- Khi Access Token hết hạn, FE tự động gọi `/refresh` để lấy token mới mà không làm gián đoạn trải nghiệm người dùng.

---

## Validation Rules

### Input Validation (Zod/Class-validator)

```typescript
interface AuthValidation {
  email: {
    required: true;
    type: 'email';
    error: 'Invalid email format';
  };

  password: {
    required: true;
    min_length: 6;
    error: 'Password must be at least 6 characters';
  };

  username: {
    required: true;
    min_length: 3;
    error: 'Username must be at least 3 characters';
  };
}
```

---

## Caching Strategy

- **Session Caching**: Không sử dụng Redis cho session ở MVP (Stateless JWT).
- **Token Invalidation**: Server check `refresh_token` trong DB khi gọi endpoint `/refresh` để hỗ trợ "Revoke Token" (ví dụ: đổi mật khẩu hoặc logout từ xa).

---

## Performance Targets

| Metric              | Target     | Notes                          |
| ------------------- | ---------- | ------------------------------ |
| Login response time | <300ms     | Bao gồm thời gian hash verify  |
| Refresh token time  | <100ms     | Tối ưu hóa query DB            |
| Concurrent logins   | 500+ users | Chịu tải cao khi có khuyến mãi |

---

## Security Considerations

```
┌────────────────────────────────────────────────────────────────┐
│                SECURITY MEASURES                                │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  🔐 Data Protection:                                            │
│     - Mật khẩu chỉ lưu dưới dạng hash (Bcrypt cost 10).         │
│     - Không trả về password field trong các API response.       │
│                                                                │
│  🔑 Access Control:                                             │
│     - JWT validation với Secret Key mạnh.                       │
│     - HTTP-only Cookies ngăn chặn tấn công XSS.                 │
│     - CSRF Protection (SameSite=Lax).                           │
│                                                                │
│  📊 Audit & Logging:                                            │
│     - Log lịch sử login thất bại để phát hiện Brute Force.      │
│     - Lưu lastLoginAt per user.                                 │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Acceptance Criteria

- [ ] AC1: Đăng ký tài khoản thành công với email duy nhất.
- [ ] AC2: Đăng nhập thành công trả về đúng User info và Role.
- [ ] AC3: Admin Login chỉ cho phép user có role ADMIN/STAFF.
- [ ] AC4: Refresh token tự động lấy access token mới khi hết hạn (Silent refresh).
- [ ] AC5: Reset password qua email flow hoạt động an toàn.
- [ ] AC6: Logout xóa sạch session và cookie ở phía client.
- [ ] AC7: Protected Routes (FE) chuyển hướng người dùng về login nếu chưa auth.
- [ ] AC8: Mật khẩu được mã hóa an toàn trong DB.

---

## Checklists

### ✅ Planning

- [x] API Contracts defined
- [x] Data Model reviewed
- [x] Security architecture approved
- [x] User flows documented

### ⚙️ Implementation

| Task ID | Task                                    | Est. | Status |
| ------- | --------------------------------------- | ---- | ------ |
| AUTH-1  | Backend: Register & Login logic         | 4h   | ✅     |
| AUTH-2  | Backend: JWT & Middleware setup         | 3h   | ✅     |
| AUTH-3  | Backend: Refresh token logic (Cookies)  | 2h   | ✅     |
| AUTH-4  | Backend: Forgot & Reset Password        | 4h   | ✅     |
| AUTH-5  | Frontend: Login & Register Forms        | 4h   | ✅     |
| AUTH-6  | Frontend: Auth Provider & useAuth hook  | 3h   | ⬜     |
| AUTH-7  | Frontend: Protected Routes & Middleware | 3h   | ⬜     |
| AUTH-8  | Testing: Unit/Integration tests         | 4h   | ⬜     |

---

## Labels

`feature` `authentication` `security` `sprint-0` `core`

## Sprint

**Sprint 0** (Week 1)

## Estimated Effort

**30-40 hours**
