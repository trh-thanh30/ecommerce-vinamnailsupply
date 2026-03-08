# [Feature] FEAT-E03: Checkout & Order Creation

## Goal

Thiết kế quy trình thanh toán (Checkout) hợp lý để chuyển đổi giỏ hàng thành đơn hàng chính thức. Tính năng này bao gồm quản lý địa chỉ giao hàng, lựa chọn phương thức thanh toán, và cơ chế khóa tồn kho (Inventory Lock) để đảm bảo không bị quá bán.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Quy trình thanh toán rời rạc                    │
│     - Người dùng phải nhập lại địa chỉ nhiều lần.               │
│     - Impact: Tỷ lệ bỏ giỏ hàng (Cart Abandonment) cao.         │
│                                                                │
│  ❌ Problem 2: Nguy cơ overselling                             │
│     - Nhiều khách cùng mua 1 sản phẩm cuối cùng.                │
│     - Impact: Phải hủy đơn, gây mất uy tín thương hiệu.         │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E03                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Address Book tiện lợi cho user.                │
│  ✅ Solution 2: Atomic Transaction tạo Order & Lock Inventory. │
│  ✅ Solution 3: Order Code Generation duy nhất & chuyên nghiệp. │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Sổ địa chỉ (Address CRUD) cho khách hàng.
  - Phí vận chuyển linh hoạt dựa trên địa chỉ.
  - Snapshot thông tin sản phẩm và giá tại thời điểm đặt hàng.
  - Tạo Order record với trạng thái PENDING.
  - Cơ chế Reserve Inventory (tăng `reserved` trong bảng Inventory).

- **Không bao gồm:**
  - Xử lý xác nhận thanh toán (Xử lý ở FEAT-E04).
  - Tra cứu vận đơn từ bên thứ 3 (GHN, GHTK - Phase 2).

---

## Dependencies

- Depends on: FEAT-E02 (Cart), Sprint 0 (Auth).
- Blocks: FEAT-E04 (Payment), FEAT-E11 (Admin Order).

---

## Data Model

### Order & Address Schema

```prisma
model Order {
  id              String   @id @default(uuid())
  orderCode       String   @unique
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  receiverName    String
  receiverPhone   String
  addressId       String
  address         Address  @relation(fields: [addressId], references: [id])

  items           OrderItem[]

  subtotal        Decimal  @db.Decimal(12, 2)
  discountAmount  Decimal  @db.Decimal(12, 2) @default(0)
  shippingFee     Decimal  @db.Decimal(12, 2)
  totalAmount     Decimal  @db.Decimal(12, 2)

  status          OrderStatus @default(PENDING)

  note            String?
  createdAt       DateTime @default(now())
}

model OrderItem {
  id              String   @id @default(uuid())
  orderId         String
  order           Order    @relation(fields: [orderId], references: [id])

  productId       String
  variantId       String?

  name            String   // Snapshot
  sku             String?  // Snapshot
  unitPrice       Decimal  @db.Decimal(12, 2)
  quantity        Int
  totalPrice      Decimal  @db.Decimal(12, 2)
}

model Address {
  id              String   @id @default(uuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  receiverName    String
  phone           String
  province        String
  district        String
  ward            String
  street          String
  isDefault       Boolean  @default(false)
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  SHIPPING
  DELIVERED
  CANCELLED
  REFUNDED
}
```

---

## API Endpoints

### User Endpoints (Authenticated)

| Method | Endpoint             | Mô tả                    | Auth   |
| ------ | -------------------- | ------------------------ | ------ |
| GET    | `/api/v1/addresses`  | Danh sách địa chỉ đã lưu | Bearer |
| POST   | `/api/v1/addresses`  | Thêm địa chỉ mới         | Bearer |
| POST   | `/api/v1/orders`     | Tạo đơn hàng (Checkout)  | Bearer |
| GET    | `/api/v1/orders/:id` | Xem chi tiết đơn hàng    | Bearer |

---

## Business Logic & User Flow

### Order Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant BE as API Service
    participant DB as Database

    User->>BE: POST /orders {addressId, couponId}
    BE->>DB: Bắt đầu Transaction

    BE->>DB: Validate Stock & Lock (Reserved += Qty)
    alt Stock OK
        BE->>DB: Tạo Order & OrderItems
        BE->>DB: Mark Coupon là đã dùng (nếu có)
        BE->>DB: Trống giỏ hàng (Cart.clear)
        BE->>DB: Commit Transaction
        BE-->>User: Trả về OrderID + Payment Info
    else Fail
        BE->>DB: Rollback
        BE-->>User: Thông báo "Lỗi đặt hàng/Hết hàng"
    end
```

---

## Validation Rules

### Input Validation

```typescript
interface CheckoutValidation {
  addressId: {
    required: true;
    type: 'string';
  };
  note: {
    max_length: 500;
  };
}
```

### Business Rule Validation

- **Rule 1:** Đơn hàng chỉ được tạo nếu tất cả sản phẩm trong giỏ còn đủ hàng (quantity - reserved >= qty).
- **Rule 2:** `orderCode` phải được sinh ngẫu nhiên theo format `ORD-YYYYMMDD-XXXXX` và không trùng.
- **Rule 3:** User chỉ được xem/hủy đơn hàng của chính mình.

---

## Acceptance Criteria

- [ ] AC1: Cho phép thêm, sửa, xóa địa chỉ nhận hàng.
- [ ] AC2: Phí vận chuyển tính toán đúng theo khu vực (dummy hoặc config-based).
- [ ] AC3: Inventory `reserved` tăng đúng bằng số lượng sản phẩm trong đơn.
- [ ] AC4: Sau khi đặt hàng, giỏ hàng của user phải trống.
- [ ] AC5: Gửi email thông báo đơn đặt hàng thành công (hoặc PENDING).

---

## Labels

`feature` `checkout` `high-priority` `sprint-2` `backend` `frontend`

## Sprint

**Sprint 2** (Week 3)

## Estimated Effort

**40-50 hours**
