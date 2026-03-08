# [Feature] FEAT-E13: Admin Dashboard - Settings

## Goal

Trung tâm cấu hình toàn bộ hệ thống sàn thương mại điện tử. Feature này cho phép Quản trị viên cao cấp (Super Admin) thiết lập thông tin cửa hàng, cấu hình cổng thanh toán Stripe, thiết lập phí vận chuyển, thuế suất và tùy chỉnh các mẫu email thông báo tự động.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Cấu hình hệ thống bị "cứng"                     │
│     - Muốn đổi tên shop hoặc logo phải sửa code và deploy lại.  │
│     - Impact: Thiếu linh hoạt, tốn chi phí kỹ thuật.            │
│                                                                │
│  ❌ Problem 2: Nguy cơ lộ bí mật hệ thống                      │
│     - Không có giao diện an toàn để cập nhật API Keys.          │
│     - Impact: Rủi ro bảo mật khi thao tác trực tiếp với file env.│
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E13                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Giao diện Configuration Management tập trung.  │
│  ✅ Solution 2: Quản lý Stripe API Keys an toàn cho Super Admin.│
│  ✅ Solution 3: Cấu hình vận chuyển & Thuế dựa trên Rules.      │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Store Profile: Tên shop, Logo, Slogan, Thông tin liên hệ, Social links.
  - Payment Settings: Cấu hình Stripe (Public Key, Secret Key, Webhook Secret).
  - Shipping Config: Thiết lập phí ship cố định (Flat rate) hoặc theo vùng.
  - Tax Settings: Thiết lập % VAT mặc định áp dụng cho đơn hàng.
  - Email Templates: Chỉnh sửa nội dung email (Order Confirmation, Reset Password).
  - Maintenance Mode: Bật/Tắt chế độ bảo trì hệ thống.

- **Không bao gồm:**
  - Quản lý DNS/Domain (Phase 2).
  - Phân quyền (RBAC) chi tiết (Thực hiện ở Sprint 0 Foundation).

---

## Dependencies

- Depends on: Sprint 0 (Foundation/Auth/Config).
- Blocks: FEAT-E04 (Cần API Keys từ Settings để hoạt động).

---

## Data Model

### Settings Schema (Key-Value pair)

```prisma
model SystemSetting {
  id              String   @id @default(uuid())
  key             String   @unique // VD: 'STORE_NAME', 'STRIPE_SECRET_KEY'
  value           String   @db.Text
  type            SettingType @default(STRING)

  group           String   // 'STORE', 'PAYMENT', 'SHIPPING'
  isSensitive     Boolean  @default(false) // Nếu true, không trả về cho client thông thường

  updatedAt       DateTime @updatedAt
}

enum SettingType {
  STRING
  NUMBER
  BOOLEAN
  JSON
}
```

---

## API Endpoints

### Admin & Super Admin Endpoints

| Method | Endpoint                        | Mô tả                  | Auth       |
| ------ | ------------------------------- | ---------------------- | ---------- |
| GET    | `/api/v1/admin/settings`        | Lấy danh sách settings | Admin      |
| PATCH  | `/api/v1/admin/settings/:key`   | Cập nhật 1 giá trị     | Admin      |
| GET    | `/api/v1/admin/settings/stripe` | Lấy cấu hình nhạy cảm  | SuperAdmin |
| PATCH  | `/api/v1/admin/settings/stripe` | Cập nhật Stripe Keys   | SuperAdmin |

---

## Business Logic & User Flow

### Stripe Config Update Flow

```mermaid
sequenceDiagram
    participant SAdmin as Super Admin
    participant FE as Admin Dashboard
    participant BE as API Service
    participant Vault as Env/Vault Service

    SAdmin->>FE: Truy cập "Payment Settings"
    FE->>BE: GET /admin/settings/stripe
    BE->>BE: Kiểm tra Role == SuperAdmin
    BE-->>FE: Trả về masked keys (***...)

    SAdmin->>FE: Nhập Secret Key mới & Save
    FE->>BE: PATCH /admin/settings/stripe
    BE->>Vault: Encryption & Save new Key
    BE-->>FE: HTTP 200 Success
    FE-->>SAdmin: Thông báo "Cập nhật thành công"
```

---

## Validation Rules

### Security Rules

- **Access Level:** Các key nhạy cảm (như Secret Key của cổng thanh toán) CHỈ Super Admin mới được đọc/ghi.
- **Validation:** Khi cập nhật Stripe Key, hệ thống nên thực hiện 1 cuộc gọi thử (Stripe API Test) để đảm bảo key hợp lệ trước khi lưu.
- **Audit Log:** Mọi thay đổi trong Settings phải được ghi log: Ai sửa? Sửa từ gì thành gì?

---

## Acceptance Criteria

- [ ] AC1: Logo và thông tin Store cập nhật hiển thị đúng trên trang khách hàng.
- [ ] AC2: Phí vận chuyển và thuế được áp dụng chính xác vào Checkout flow.
- [ ] AC3: Stripe Keys được lưu trữ an toàn (mã hóa hoặc Secret Manager).
- [ ] AC4: Admin có quyền thấp hơn không xem được thông tin thanh toán nhạy cảm.
- [ ] AC5: Email gửi đi sử dụng đúng template và placeholders đã cấu hình.

---

## Labels

`feature` `admin` `settings` `configuration` `sprint-5` `backend` `frontend`

## Sprint

**Sprint 5** (Week 6)

## Estimated Effort

**30-40 hours**
