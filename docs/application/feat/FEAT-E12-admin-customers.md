# [Feature] FEAT-E12: Admin Dashboard - Customer Management

## Goal

Cung cấp công cụ quản lý cơ sở dữ liệu khách hàng tập trung. Feature này cho phép Admin xem danh sách khách hàng, tra cứu lịch sử mua sắm chi tiết của từng người, và thực hiện các thao tác quản trị như kích hoạt hoặc tạm khóa tài khoản để đảm bảo an ninh và chính sách của sàn thương mại điện tử.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khó khăn khi hỗ trợ khách hàng                  │
│     - Không biết khách hàng này đã mua bao nhiêu đơn.           │
│     - Impact: Nhân viên CSKH thiếu thông tin để xử lý khiếu nại.│
│                                                                │
│  ❌ Problem 2: Không thể xử lý hành vi gian lận                │
│     - Không có cách nào để khóa các tài khoản spam/bom hàng.    │
│     - Impact: Ảnh hưởng đến vận hành và gây thiệt hại cho shop. │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E12                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Customer List View với thống kê mua hàng nhanh.│
│  ✅ Solution 2: Customer Detail Profile (Order history & Address).│
│  ✅ Solution 3: Tài khoản Status Management (Active/Suspended). │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Danh sách khách hàng với phân trang và tìm kiếm (Tên, Email, SĐT).
  - Chi tiết khách hàng: Thông tin cá nhân, danh sách đơn hàng đã đặt, các địa chỉ đã lưu.
  - Quản lý trạng thái tài khoản: SUSPENDED (Tạm khóa), ACTIVE (Hoạt động).
  - Thống kê cơ bản cho từng khách hàng: Tổng chi tiêu (Total Spend), Tổng số đơn (Order Count).

- **Không bao gồm:**
  - Chat trực tiếp với khách hàng (Phase 2).
  - Phân loại khách hàng (Customer Segment - Phase 2).

---

## Dependencies

- Depends on: FEAT-E06 (Customer Account).
- Blocks: Không có feature nào bị block trực tiếp.

---

## Data Model

_Sử dụng model **User** và **Address** đã định nghĩa trong FEAT-E06 và FEAT-E03._

---

## API Endpoints

### Admin Endpoints (Restricted to Role: ADMIN)

| Method | Endpoint                             | Mô tả                        | Auth  |
| ------ | ------------------------------------ | ---------------------------- | ----- |
| GET    | `/api/v1/admin/customers`            | Danh sách khách hàng         | Admin |
| GET    | `/api/v1/admin/customers/:id`        | Xem chi tiết khách hàng      | Admin |
| PATCH  | `/api/v1/admin/customers/:id/status` | Tạm khóa/Kích hoạt tài khoản | Admin |
| PUT    | `/api/v1/admin/customers/:id`        | Cập nhật thông tin khách     | Admin |

---

## Business Logic & User Flow

### Customer Audit Flow

```mermaid
sequenceDiagram
    participant Admin
    participant FE as Admin Dashboard
    participant BE as API Service
    participant DB as Database

    Admin->>FE: Tìm kiếm khách hàng theo Email
    FE->>BE: GET /admin/customers?q=email@example.com
    BE->>DB: Query User table
    DB-->>BE: User data
    BE-->>FE: Hiển thị danh sách khách hàng

    Admin->>FE: Click xem chi tiết
    FE->>BE: GET /admin/customers/:id
    BE->>DB: Query User + Orders + Addresses
    DB-->>BE: Full profile data
    BE-->>FE: Hiển thị Profile 360 độ
```

---

## Validation Rules

### Security Rules

- **Role Protection:** Chỉ Admin có quyền xem thông tin chi tiết và lịch sử đơn hàng của khách.
- **Status Effect:** Khi trạng thái chuyển sang `SUSPENDED`, hệ thống phải thu hồi (revoke) mọi Refresh Token hiện có của user đó để họ bị logout ngay lập tức.
- **Privacy:** Admin không thể xem mật khẩu (Password hash) của khách hàng.

---

## Acceptance Criteria

- [ ] AC1: Có thể liệt kê khách hàng và lọc theo ngày đăng ký.
- [ ] AC2: Thống kê "Tổng chi tiêu" của khách hàng tự động cập nhật khi đơn hàng chuyển sang DELIVERED.
- [ ] AC3: Nút Tạm khóa hoạt động và ngăn cản user đăng nhập vào hệ thống.
- [ ] AC4: Admin có thể sửa thông tin email/tên cho khách hàng trong trường hợp khẩn cấp.
- [ ] AC5: Toàn bộ lịch sử đặt hàng của khách hiển thị chính xác trong trang chi tiết.

---

## Labels

`feature` `admin` `customer` `management` `sprint-5` `backend` `frontend`

## Sprint

**Sprint 5** (Week 6)

## Estimated Effort

**30-40 hours**
