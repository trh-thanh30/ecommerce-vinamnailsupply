# [Feature] FEAT-E10: Admin Dashboard - Product Management

## Goal

Cung cấp bộ công cụ quản trị mạnh mẽ để kiểm soát toàn bộ vòng đời của sản phẩm trên nền tảng. Feature này cho phép Admin thực hiện các thao tác CRUD (Thêm, Sửa, Xoá, Truy vấn) sản phẩm, quản lý đa biến thể chuyên sâu, cấu hình danh mục/thương hiệu và theo dõi biến động tồn kho một cách chính xác.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khó khăn khi cập nhật thông tin hàng hóa        │
│     - Phải can thiệp trực tiếp vào Database để đổi giá/ảnh.     │
│     - Impact: Dễ sai sót dữ liệu, tốn thời gian vận hành.       │
│                                                                │
│  ❌ Problem 2: Không quản lý được các thuộc tính phức tạp      │
│     - Một đôi giày có nhiều size và màu sắc khác nhau.          │
│     - Impact: Khách hàng đặt nhầm, tỷ lệ đổi trả cao.           │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E10                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Giao diện Form sản phẩm trực quan, đa năng.    │
│  ✅ Solution 2: Matrix Variant Management (Màu x Size x ...). │
│  ✅ Solution 3: Bulk operations (Cập nhật hàng loạt).           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Create/Update sản phẩm với Rich text editor cho mô tả.
  - Image Upload & Gallery management (Tích hợp Cloud storage).
  - Variant Grid: Quản lý SKU, giá, và tồn kho riêng cho từng biến thể.
  - Category & Brand management (CRUD & Hierarchy).
  - Inventory Adjustment: Nhập thêm hàng, điều chỉnh kho thủ công kèm lý do.
  - Search & Filter sản phẩm theo nhiều tiêu chí (Admin view).

- **Không bao gồm:**
  - Hệ thống review của Admin (Thực hiện ở FEAT-E07).
  - AI viết mô tả sản phẩm (Phase 2).

---

## Dependencies

- Depends on: FEAT-E01 (Core Product Models).
- Blocks: FEAT-E11 (Order Management - Cần sản phẩm để xử lý đơn).

---

## Data Model

_Sử dụng model **Product**, **ProductVariant**, **Category**, **Brand**, **Inventory** đã định nghĩa trong FEAT-E01._

### Mở rộng model InventoryLog (Tracking)

```prisma
model InventoryLog {
  id              String   @id @default(uuid())
  inventoryId     String
  inventory       Inventory @relation(fields: [inventoryId], references: [id])

  type            InventoryLogType // IN, OUT, ADJUSTMENT, ORDER_RESERVE, ORDER_RELEASE
  quantity        Int
  previousQty     Int
  newQty          Int

  reason          String?
  actorId         String?  // Admin ID thực hiện

  createdAt       DateTime @default(now())
}

enum InventoryLogType {
  IN
  OUT
  ADJUSTMENT
  ORDER_RESERVE
  ORDER_RELEASE
}
```

---

## API Endpoints

### Admin Endpoints (Restricted to Role: ADMIN)

| Method | Endpoint                      | Mô tả                       | Auth  |
| ------ | ----------------------------- | --------------------------- | ----- |
| POST   | `/api/v1/admin/products`      | Tạo sản phẩm mới            | Admin |
| PUT    | `/api/v1/admin/products/:id`  | Cập nhật thông tin          | Admin |
| GET    | `/api/v1/admin/products`      | Danh sách (kèm báo cáo kho) | Admin |
| POST   | `/api/v1/admin/inventory/adj` | Điều chỉnh kho thủ công     | Admin |
| DELETE | `/api/v1/admin/products/:id`  | Xóa mềm sản phẩm            | Admin |

---

## Business Logic & User Flow

### Bulk Inventory Update Flow

```mermaid
sequenceDiagram
    participant Admin
    participant FE as Admin Dashboard
    participant BE as API Service
    participant DB as Database

    Admin->>FE: Chọn nhiều sản phẩm -> "Cập nhật giá"
    FE->>BE: PATCH /admin/products/bulk {ids, priceChange}

    BE->>DB: Bắt đầu Transaction
    loop Cho mỗi ID
        BE->>DB: Update Price & Variant Price
        BE->>DB: Ghi log thay đổi
    end
    BE->>DB: Commit Transaction

    BE-->>FE: HTTP 200 OK (Processed count)
    FE-->>Admin: Thông báo "Cập nhật thành công X sản phẩm"
```

---

## Validation Rules

### Data Integrity

- **SKU Format:** SKU phải tuân theo chuẩn quy định (VD: PRD-CAT-NAME-VAR).
- **Price Consistency:** Giá của sản phẩm biến thể không được thấp hơn `costPrice` để bảo vệ lợi nhuận.
- **Image Removal:** Khi xoá ảnh sản phẩm, cần xoá cả file vật lý trên Cloud storage (hoặc đánh dấu xoá).

---

## Acceptance Criteria

- [ ] AC1: Admin có thể tạo sản phẩm với ít nhất 2 loại biến thể (màu sắc, kích thước).
- [ ] AC2: Chức năng upload ảnh hỗ trợ kéo thả và sắp xếp thứ tự hiển thị.
- [ ] AC3: Logs tồn kho ghi lại chính xác ai đã thay đổi số lượng và vào lúc nào.
- [ ] AC4: Có thể lọc nhanh các sản phẩm đang hết hàng (Out of stock).
- [ ] AC5: Giao diện responsive tốt để Admin có thể cập nhật nhanh trên tablet/mobile.

---

## Labels

`feature` `admin` `product` `inventory` `sprint-5` `backend` `frontend`

## Sprint

**Sprint 5** (Week 6)

## Estimated Effort

**50-60 hours**
