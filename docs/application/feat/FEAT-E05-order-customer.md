# [Feature] FEAT-E05: Order Management (Customer View)

## Goal

Cung cấp cho khách hàng khả năng theo dõi lịch sử mua hàng, trạng thái đơn hàng thời gian thực và thực hiện các thao tác tự phục vụ như Hủy đơn hoặc Yêu cầu hoàn hàng.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khách không biết đơn hàng đang ở đâu            │
│     - Phải gọi tổng đài để hỏi về thời gian giao hàng.         │
│     - Impact: Chi phí vận hành tăng, khách hàng lo lắng.        │
│                                                                │
│  ❌ Problem 2: Bất tiện khi muốn thay đổi ý định                │
│     - Muốn hủy đơn vừa đặt không có nút tự bấm.                 │
│     - Impact: Tỷ lệ giao hàng thất bại (RTS) tăng cao.          │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E05                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Cổng tra cứu Order History chi tiết.           │
│  ✅ Solution 2: Order Timeline trực quan (Tạo -> Giao đi...).  │
│  ✅ Solution 3: Nút Hủy đơn cho các đơn PENDING.               │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Danh sách đơn hàng với phân loại trạng thái.
  - Trang chi tiết đơn hàng (Items, Payment Info, Shipping Address).
  - Lịch sử thay đổi trạng thái (Timeline).
  - Nút Hủy đơn (Chỉ cho trạng thái PENDING/CONFIRMED chưa đóng gói).
  - Yêu cầu Hoàn hàng/Hoàn tiền (Return Request) trong vòng 30 ngày.

- **Không bao gồm:**
  - Chỉnh sửa thông tin đơn hàng sau khi đã đặt (Sửa địa chỉ, đổi món - Phase 2).
  - Chat trực tiếp với shipper.

---

## Dependencies

- Depends on: FEAT-E03 (Checkout), FEAT-E04 (Payment).
- Blocks: FEAT-E07 (Reviews - Chỉ review được sau khi Delivered).

---

## Data Model

_Sử dụng model **Order** và **OrderItem** đã định nghĩa trong FEAT-E03._

### Mở rộng model Order (Timeline support)

```prisma
// Thêm các trường tracking
model Order {
  // ... (Trường cũ)

  statusTimeline  Json? // [{"status": "PENDING", "time": "2026-03-08T10:00:00Z"}, ...]
  cancelReason    String?
  returnReason    String?

  shippedAt       DateTime?
  deliveredAt     DateTime?
}
```

---

## API Endpoints

### User Endpoints (Authenticated)

| Method | Endpoint                            | Mô tả                       | Auth   |
| ------ | ----------------------------------- | --------------------------- | ------ |
| GET    | `/api/v1/orders`                    | Danh sách đơn hàng của user | Bearer |
| GET    | `/api/v1/orders/:id`                | Chi tiết 1 đơn hàng         | Bearer |
| PUT    | `/api/v1/orders/:id/cancel`         | Hủy đơn hàng                | Bearer |
| POST   | `/api/v1/orders/:id/return-request` | Yêu cầu trả hàng            | Bearer |

---

## Business Logic & User Flow

### Order Tracking Flow

```mermaid
sequenceDiagram
    participant User
    participant BE as API Service
    participant DB as Database

    User->>BE: GET /orders/:id
    BE->>DB: Query Order + Items + Payment
    DB-->>BE: Order Data

    BE->>BE: Format status timeline
    BE-->>User: Hiển thị giao diện "Hành trình đơn hàng"

    opt Hủy đơn
        User->>BE: PUT /orders/:id/cancel
        BE->>DB: Kiểm tra trạng thái hiện tại
        alt Status is PENDING/CONFIRMED
            BE->>DB: Update status = CANCELLED
            BE->>DB: Giải phóng Reserved Inventory
            BE-->>User: Thông báo "Hủy thành công"
        else Too Late
            BE-->>User: Lỗi "Đơn đã được giao đi, không thể hủy"
        end
    end
```

---

## Validation Rules

### Business Rules

- **Cancel Rule:** Không cho phép khách hàng tự hủy nếu đơn đã chuyển sang trạng thái PROCESSING hoặc SHIPPING.
- **Return Rule:** Chỉ cho phép yêu cầu trả hàng nếu đơn ở trạng thái DELIVERED và không quá 30 ngày kể từ ngày nhận.
- **Access Rule:** Chỉ chủ sở hữu đơn hàng (`userId`) mới được phép truy cập API chi tiết đơn.

---

## Acceptance Criteria

- [ ] AC1: Danh sách đơn hàng sắp xếp theo thời gian mới nhất lên đầu.
- [ ] AC2: Trạng thái đơn hàng cập nhật đúng theo thời gian thực (sau khi thanh toán, sau khi ship).
- [ ] AC3: Nút Hủy đơn chỉ hiển thị khi điều kiện trạng thái cho phép.
- [ ] AC4: Lịch sử Timeline hiển thị rõ ngày giờ từng bước.
- [ ] AC5: Toàn bộ thông tin giá tiền, giảm giá snapshot đúng như lúc checkout.

---

## Labels

`feature` `order` `management` `sprint-4` `backend` `frontend`

## Sprint

**Sprint 4** (Week 5)

## Estimated Effort

**30-40 hours**
