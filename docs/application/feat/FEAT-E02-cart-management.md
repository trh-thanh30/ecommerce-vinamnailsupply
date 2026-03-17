# [Feature] FEAT-E02: Shopping Cart Management

## Goal

Cung cấp tính năng giỏ hàng linh hoạt, cho phép người dùng quản lý bộ sưu tập sản phẩm trước khi thanh toán. Hệ thống hỗ trợ cập nhật số lượng, áp dụng mã giảm giá và tính toán phí vận chuyển sơ bộ.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khách hàng chỉ mua được 1 sản phẩm              │
│     - Không có nơi tập hợp các món đồ muốn mua.                 │
│     - Impact: Giá trị mỗi đơn hàng (AOV) thấp.                  │
│                                                                │
│  ❌ Problem 2: Không linh hoạt trong việc thay đổi định lượng   │
│     - Người dùng phải quay lại trang sản phẩm để đổi số lượng.  │
│     - Impact: Gây khó chịu, gián đoạn quy trình mua sắm.        │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E02                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Giỏ hàng Persistent (DB + LocalStorage).       │
│  ✅ Solution 2: Cập nhật số lượng & Xóa item tức thì.           │
│  ✅ Solution 3: Áp dụng mã Coupon ngay trong giỏ hàng.          │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Thêm sản phẩm vào giỏ (yêu cầu đăng nhập).
  - Danh sách items với giá tạm tính.
  - Cập nhật số lượng (kèm validation stock).
  - Áp dụng/Hủy Coupon.
  - Tính phí ship cơ bản dựa trên địa chỉ lưu sẵn.

- **Không bao gồm:**
  - Mua hàng không cần đăng nhập (Guest Checkout - Phase 2).
  - Danh sách yêu thích (Wishlist).

---

## Dependencies

- Depends on: FEAT-E01 (Product), Sprint 0 (Auth).
- Blocks: FEAT-E03 (Checkout).

---

## Data Model

### Cart Schema

```prisma
model Cart {
  id              String   @id @default(uuid())
  userId          String   @unique
  user            User     @relation(fields: [userId], references: [id])

  items           CartItem[]
  couponId        String?
  coupon          Coupon?  @relation(fields: [couponId], references: [id])

  subtotal        Decimal  @db.Decimal(12, 2) @default(0)
  discountAmount  Decimal  @db.Decimal(12, 2) @default(0)
  shippingFee     Decimal  @db.Decimal(12, 2) @default(0)
  total           Decimal  @db.Decimal(12, 2) @default(0)

  updatedAt       DateTime @updatedAt
}

model CartItem {
  id              String   @id @default(uuid())
  cartId          String
  cart            Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)

  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  variantId       String?
  variant         ProductVariant? @relation(fields: [variantId], references: [id])

  quantity        Int
  unitPrice       Decimal  @db.Decimal(12, 2)
  totalPrice      Decimal  @db.Decimal(12, 2)
}
```

---

## API Endpoints

### User Endpoints (Authenticated)

| Method | Endpoint                 | Mô tả                 | Auth   |
| ------ | ------------------------ | --------------------- | ------ |
| GET    | `/api/v1/cart`           | Xem giỏ hàng hiện tại | Bearer |
| POST   | `/api/v1/cart/items`     | Thêm item mới vào giỏ | Bearer |
| PUT    | `/api/v1/cart/items/:id` | Cập nhật số lượng     | Bearer |
| DELETE | `/api/v1/cart/items/:id` | Xoá sản phẩm khỏi giỏ | Bearer |
| POST   | `/api/v1/cart/coupon`    | Áp dụng mã giảm giá   | Bearer |

---

## Business Logic & User Flow

### Cart Interaction Flow

- [Detailed Use Case: Add to Cart (UC-CART-001)](./FEAT-E02-cart-management-use-case-add-to-cart.md)

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as API Service
    participant DB as Database

    User->>FE: Bấm "Thêm vào giỏ"
    FE->>BE: POST /cart/items {variantId, qty}

    BE->>DB: Kiểm tra tồn kho khả dụng
    DB-->>BE: Inventory (quantity - reserved)

    alt Stock Available
        BE->>DB: Update/Insert CartItem
        BE-->>FE: HTTP 201 Success
        FE-->>User: Hiển thị Toast thông báo thành công
    else Out of Stock
        BE-->>FE: HTTP 400 "Not enough stock"
        FE-->>User: Hiển thị lỗi "Hết hàng"
    end
```

---

## Validation Rules

### Input Validation

```typescript
interface CartValidation {
  quantity: {
    required: true;
    type: 'number';
    min: 1;
    max: 100; // Anti-bot/spam
  };
  variantId: {
    required: true;
    type: 'string';
  };
}
```

### Business Rule Validation

- **Rule 1:** Số lượng mới không được vượt quá tồn kho khả dụng.
- **Rule 2:** Khi add cùng một `variantId`, hệ thống tự tăng `quantity` thay vì tạo row mới.
- **Rule 3:** Coupon phải còn hạn sử dụng và đạt giá trị đơn hàng tối thiểu.

---

## Acceptance Criteria

- [ ] AC1: Có thể thêm sản phẩm/biến thể vào giỏ hàng.
- [ ] AC2: Giỏ hàng đồng bộ giữa các thiết bị sau khi đăng nhập.
- [ ] AC3: Nút tăng/giảm số lượng hoạt động mượt mà với validation stock.
- [ ] AC4: Tổng tiền được tính lại ngay lập tức khi thay đổi item hoặc coupon.
- [ ] AC5: Giỏ hàng tự xóa sạch sau khi Order được tạo thành công.

---

## Labels

`feature` `cart` `high-priority` `sprint-2` `backend` `frontend`

## Sprint

**Sprint 2** (Week 3)

## Estimated Effort

**30-40 hours**
