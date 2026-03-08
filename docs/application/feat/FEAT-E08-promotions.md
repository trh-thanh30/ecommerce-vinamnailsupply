# [Feature] FEAT-E08: Promotions & Discounts

## Goal

Thiết kế hệ thống khuyến mãi linh hoạt để kích cầu mua sắm. Feature bao gồm việc tạo và quản lý mã giảm giá (Coupons), các gói sản phẩm mua kèm (Combos), và các quy tắc giảm giá tự động nhằm tối ưu hóa doanh thu và trải nghiệm khách hàng.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Thiếu công cụ marketing trực tiếp               │
│     - Không thể chạy các chương trình giảm giá dịp lễ/tết.      │
│     - Impact: Khó giữ chân khách hàng cũ và thu hút khách mới.  │
│                                                                │
│  ❌ Problem 2: Khó khăn trong việc tăng AOV                    │
│     - Không thể khuyến khích khách mua nhiều hơn để nhận ưu đãi.│
│     - Impact: Giá trị đơn hàng trung bình (AOV) thấp.           │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E08                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Coupon engine hỗ trợ đa dạng loại giảm giá.    │
│  ✅ Solution 2: Combo/Bundle sản phẩm với giá ưu đãi.          │
│  ✅ Solution 3: Hệ thống giới hạn lượt dùng (Usage Limit).     │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Coupons: Giảm theo % hoặc số tiền cố định, miễn phí vận chuyển.
  - Thiết lập điều kiện: Giá trị đơn hàng tối thiểu, ngày hiệu lực.
  - Quản lý lượt dùng: Tổng lượt dùng toàn hệ thống và giới hạn mỗi user.
  - Combos: Mua nhóm sản phẩm A + B với giá thấp hơn mua lẻ.
  - Giao diện Admin để quản lý danh sách khuyến mãi.

- **Không bao gồm:**
  - Flash Sale theo giờ (Phase 2).
  - Chương trình khách hàng thân thiết/Point system (Phase 2).

---

## Dependencies

- Depends on: FEAT-E01 (Product).
- Blocks: FEAT-E02 (Cart - Cần validate coupon), FEAT-E03 (Checkout).

---

## Data Model

### Coupon & Combo Schema

```prisma
model Coupon {
  id              String   @id @default(uuid())
  code            String   @unique
  name            String

  type            CouponType  // PERCENTAGE, FIXED, FREE_SHIP
  discountValue   Decimal  @db.Decimal(12, 2)
  maxDiscount     Decimal? @db.Decimal(12, 2)
  minOrderValue   Decimal? @db.Decimal(12, 2)

  usageLimit      Int?
  usageCount      Int      @default(0)
  perUserLimit    Int      @default(1)

  isActive        Boolean  @default(true)
  startAt         DateTime?
  endAt           DateTime?

  orders          Order[]
  createdAt       DateTime @default(now())
}

enum CouponType {
  PERCENTAGE
  FIXED
  FREE_SHIP
}

model Combo {
  id              String   @id @default(uuid())
  name            String
  description     String?
  discountPrice   Decimal  @db.Decimal(12, 2)

  isActive        Boolean  @default(true)
  items           ComboItem[]
}

model ComboItem {
  id              String   @id @default(uuid())
  comboId         String
  combo           Combo    @relation(fields: [comboId], references: [id])
  productId       String
  product         Product  @relation(fields: [productId], references: [id])
}
```

---

## API Endpoints

### Public & User Endpoints

| Method | Endpoint              | Mô tả                    | Auth   |
| ------ | --------------------- | ------------------------ | ------ |
| GET    | `/api/v1/combos`      | Danh sách combos đang có | Public |
| POST   | `/api/v1/cart/coupon` | Áp dụng mã vào giỏ hàng  | Bearer |

### Admin Endpoints

| Method | Endpoint                | Mô tả                      | Auth  |
| ------ | ----------------------- | -------------------------- | ----- |
| POST   | `/api/v1/admin/coupons` | Tạo mã giảm giá mới        | Admin |
| GET    | `/api/v1/admin/coupons` | Danh sách mã (kèm báo cáo) | Admin |
| POST   | `/api/v1/admin/combos`  | Tạo combo sản phẩm         | Admin |

---

## Business Logic & User Flow

### Coupon Validation Flow

```mermaid
flowchart TD
    Start([User nhập Coupon]) --> CheckStatus{Coupon ACTIVE?}
    CheckStatus -- No --> Fail[Lỗi: Mã không tồn tại/hết hạn]
    CheckStatus -- Yes --> CheckDate{Trong thời gian hiệu lực?}
    CheckDate -- No --> Fail
    CheckDate -- Yes --> CheckValue{Đạt Min Order Value?}
    CheckValue -- No --> Fail
    CheckValue -- Yes --> CheckUsage{Còn lượt dùng?}
    CheckUsage -- No --> Fail
    CheckUsage -- Yes --> Apply[Tính toán lại Tổng tiền đơn hàng]
```

---

## Validation Rules

### Configuration Rules

- **percentage:** Giá trị từ 1 đến 100.
- **maxDiscount:** Cần thiết cho loại PERCENTAGE để tránh giảm quá sâu.
- **uniqueCode:** `code` phải là duy nhất (VD: HELLO2026).

### Execution Rules

- **Coupon-Cart Sync:** Khi user xóa item khỏi giỏ dẫn đến `subtotal` < `minOrderValue`, coupon phải tự động bị gỡ bỏ.
- **Atomic Usage:** Việc tăng `usageCount` phải nằm trong transaction lúc Checkout để tránh race condition.

---

## Acceptance Criteria

- [ ] AC1: Mã giảm giá hoạt động chính xác cho cả 3 loại (%, cố định, free ship).
- [ ] AC2: Không cho phép sử dụng mã đã hết lượt hoặc hết hạn.
- [ ] AC3: Một user không thể dùng quá `perUserLimit` cho cùng một mã.
- [ ] AC4: Combo sản phẩm hiển thị giá ưu đãi và tự động thêm tất cả items vào giỏ.
- [ ] AC5: Admin có thể tạm dừng (Deactivate) bất kỳ mã nào ngay lập tức.

---

## Labels

`feature` `marketing` `promotion` `sprint-4` `backend` `frontend`

## Sprint

**Sprint 4** (Week 5)

## Estimated Effort

**40-50 hours**
