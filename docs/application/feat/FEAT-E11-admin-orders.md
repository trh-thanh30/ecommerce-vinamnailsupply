# [Feature] FEAT-E11: Admin Dashboard - Order Management

## Goal

Thiết lập trung tâm điều hành xử lý đơn hàng dành cho bộ phận vận hành (Ops team). Feature này cho phép Admin theo dõi toàn bộ luồng đơn hàng từ khi khách đặt đến khi giao hàng thành công, thực hiện cập nhật trạng thái đơn, xử lý hoàn tiền và ghi chú nội bộ để đảm bảo quy trình fulfillment diễn ra trơn chu.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Quy trình xử lý đơn thủ công                    │
│     - Không có nơi tập trung để biết đơn nào cần đóng gói.      │
│     - Impact: Thời gian giao hàng chậm, nhầm lẫn đơn hàng.      │
│                                                                │
│  ❌ Problem 2: Khó khăn trong việc phối hợp team               │
│     - Nhiều admin cùng xử lý 1 đơn nhưng không biết ai làm gì.  │
│     - Impact: Trùng lặp công việc hoặc bỏ sót đơn hàng.         │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E11                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Bảng quản lý đơn tập trung với Status filter.  │
│  ✅ Solution 2: Order Detail View đầy đủ lịch sử & ghi chú.    │
│  ✅ Solution 3: Tích hợp nút Refund trực tiếp qua Stripe API.  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Danh sách đơn hàng với bộ lọc nâng cao (Trạng thái, Tên khách, Ngày đặt, SKU).
  - Chi tiết đơn hàng: Items, Payment status, Shipping info, Audit timeline.
  - Cập nhật trạng thái đơn (Pending -> Confirmed -> Processing -> Shipping -> Delivered).
  - Xử lý hoàn tiền (Refund) một phần hoặc toàn bộ.
  - Ghi chú nội bộ (Internal notes) dành cho nhân viên vận hành.
  - In hóa đơn/Phiếu đóng gói (Packing Slip) cơ bản.

- **Không bao gồm:**
  - Tự động gán đơn cho đơn vị vận chuyển (Phase 2 integration).
  - Quản lý kho của nhà cung cấp (Dropshipping - Phase 2).

---

## Dependencies

- Depends on: FEAT-E03 (Orders), FEAT-E04 (Payments).
- Blocks: FEAT-E05 (Order Status của User phụ thuộc vào Admin update).

---

## Data Model

_Sử dụng model **Order**, **OrderItem**, **Payment**, **Refund** đã định nghĩa trước đó._

### Mở rộng model OrderNote (Internal Communication)

```prisma
model OrderNote {
  id              String   @id @default(uuid())
  orderId         String
  order           Order    @relation(fields: [orderId], references: [id])

  adminId         String
  adminName       String   // Cache tên admin tại thời điểm ghi chú

  content         String   @db.Text
  isInternal      Boolean  @default(true) // Chỉ admin xem được

  createdAt       DateTime @default(now())
}
```

---

## API Endpoints

### Admin Endpoints (Restricted to Role: ADMIN)

| Method | Endpoint                          | Mô tả                       | Auth  |
| ------ | --------------------------------- | --------------------------- | ----- |
| GET    | `/api/v1/admin/orders`            | Danh sách đơn hàng toàn sàn | Admin |
| GET    | `/api/v1/admin/orders/:id`        | Xem chi tiết đơn            | Admin |
| PATCH  | `/api/v1/admin/orders/:id/status` | Cập nhật trạng thái đơn     | Admin |
| POST   | `/api/v1/admin/orders/:id/refund` | Thực hiện refund qua Stripe | Admin |
| POST   | `/api/v1/admin/orders/:id/notes`  | Thêm ghi chú nội bộ         | Admin |

---

## Business Logic & User Flow

### Order Fulfillment Flow

```mermaid
stateDiagram-v2
    [*] --> PENDING: Khách đặt đơn
    PENDING --> CONFIRMED: Admin xác nhận đơn / Thanh toán xong
    CONFIRMED --> PROCESSING: In phiếu & Đóng gói
    PROCESSING --> SHIPPING: Giao cho bưu tá
    SHIPPING --> DELIVERED: Khách nhận hàng thành công

    PENDING --> CANCELLED: Khách/Admin hủy
    SHIPPING --> CANCELLED: Giao thất bại

    DELIVERED --> REFUNDED: Trả hàng & Hoàn tiền
```

---

## Validation Rules

### State Transition Rules

- **Lock Rule:** Đơn đã ở trạng thái `CANCELLED` hoặc `DELIVERED` không được đổi ngược lại các trạng thái xử lý khác.
- **Refund Validation:** Số tiền refund không được lớn hơn số tiền đã thanh toán thực tế của đơn.
- **Auto-Inventory:** Khi đơn đổi sang `CANCELLED`, hệ thống phải tự động gọi hàm `releaseInventory` để trả hàng về kho.

---

## Acceptance Criteria

- [ ] AC1: Có thể xem danh sách đơn hàng cần xử lý (Status = PENDING/CONFIRMED).
- [ ] AC2: Thay đổi trạng thái đơn hàng phản ánh ngay lập tức lên trang Tracking của User (FEAT-E05).
- [ ] AC3: Refund qua Dashboard tự động gọi Stripe API và ghi nhận ID giao dịch hoàn tiền.
- [ ] AC4: Ghi chú nội bộ hiển thị rõ người viết và thời gian, không hiển thị phía khách hàng.
- [ ] AC5: Hệ thống log lại mọi hành động thay đổi trạng thái của Admin (Audit log).

---

## Labels

`feature` `admin` `order` `management` `sprint-5` `backend` `frontend`

## Sprint

**Sprint 5** (Week 6)

## Estimated Effort

**40-50 hours**
