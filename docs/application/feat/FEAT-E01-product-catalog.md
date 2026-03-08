# [Feature] FEAT-E01: Product Catalog System

## Goal

Xây dựng hệ thống danh mục sản phẩm hoàn chỉnh, cho phép người dùng tìm kiếm, lọc và xem chi tiết sản phẩm với các biến thể khác nhau. Đồng thời cung cấp công cụ quản lý cho Admin để cập nhật thông tin sản phẩm và theo dõi tồn kho.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khách hàng không tìm được sản phẩm              │
│     - Không có bộ lọc theo danh mục, thương hiệu hoặc giá.      │
│     - Impact: Giảm tỷ lệ chuyển đổi, khách hàng rời bỏ trang.   │
│                                                                │
│  ❌ Problem 2: Khó khăn trong quản lý tồn kho                  │
│     - Admin không biết sản phẩm nào sắp hết hàng.               │
│     - Impact: Overselling, gây trải nghiệm xấu cho khách hàng.  │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E01                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Cung cấp bộ lọc và tìm kiếm thông minh.        │
│  ✅ Solution 2: Hỗ trợ biến thể sản phẩm (size, màu sắc).      │
│  ✅ Solution 3: Hệ thống Inventory tracking tích hợp.          │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Danh sách sản phẩm với pagination.
  - Bộ lọc theo category, brand, giá.
  - Tìm kiếm full-text.
  - Chi tiết sản phẩm với gallery ảnh và chọn biến thể.
  - Quản lý CRUD sản phẩm và biến thể (Admin).
  - Quản lý tồn kho (Inventory) và log lịch sử.

- **Không bao gồm:**
  - Hệ thống gợi ý sản phẩm thông minh (Phase 2).
  - Đánh giá sản phẩm (FEAT-E07).

---

## Dependencies

- Depends on: Sprint 0 (Foundation, Auth, Config).
- Blocks: FEAT-E02 (Cart), FEAT-E03 (Checkout).

---

## Data Model

### Product Catalog Schema

```prisma
model Product {
  id              String   @id @default(uuid())
  name            String   @unique
  slug            String   @unique
  description     String?  @db.Text

  categoryId      String
  category        Category @relation(fields: [categoryId], references: [id])

  brandId         String?
  brand           Brand?   @relation(fields: [brandId], references: [id])

  basePrice       Decimal  @db.Decimal(12, 2)
  salePrice       Decimal? @db.Decimal(12, 2)
  costPrice       Decimal? @db.Decimal(12, 2)

  thumbnail       String
  images          String[]

  status          ProductStatus @default(ACTIVE)
  isFeatured      Boolean  @default(false)

  variants        ProductVariant[]
  inventory       Inventory?
  reviews         Review[]
  orderItems      OrderItem[]

  soldCount       Int      @default(0)
  viewCount       Int      @default(0)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?
}

model ProductVariant {
  id              String   @id @default(uuid())
  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  name            String
  sku             String   @unique
  price           Decimal  @db.Decimal(12, 2)
  costPrice       Decimal? @db.Decimal(12, 2)

  attributes      Json     // {"color": "Red", "size": "L"}
  imageUrl        String?

  inventory       Inventory?
  isActive        Boolean  @default(true)
}

model Inventory {
  id              String   @id @default(uuid())
  productId       String?  @unique
  product         Product? @relation(fields: [productId], references: [id])

  variantId       String?  @unique
  variant         ProductVariant? @relation(fields: [variantId], references: [id])

  quantity        Int      @default(0)
  reserved        Int      @default(0)
  minQuantity     Int      @default(5)

  logs            InventoryLog[]
  updatedAt       DateTime @updatedAt
}

enum ProductStatus {
  ACTIVE
  INACTIVE
  DRAFT
  ARCHIVED
}
```

---

## API Endpoints

### Public Endpoints (read-only)

| Method | Endpoint               | Mô tả                      | Auth   |
| ------ | ---------------------- | -------------------------- | ------ |
| GET    | `/api/v1/products`     | Danh sách sản phẩm (query) | Public |
| GET    | `/api/v1/products/:id` | Chi tiết sản phẩm          | Public |
| GET    | `/api/v1/categories`   | Cấu trúc danh mục          | Public |

### Admin Endpoints (write permissions)

| Method | Endpoint                     | Mô tả              | Auth  |
| ------ | ---------------------------- | ------------------ | ----- |
| POST   | `/api/v1/admin/products`     | Tạo mới sản phẩm   | Admin |
| PUT    | `/api/v1/admin/products/:id` | Cập nhật sản phẩm  | Admin |
| POST   | `/api/v1/admin/inventory`    | Điều chỉnh tồn kho | Admin |

---

## Business Logic & User Flow

### Product Selection Flow

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as API Service
    participant DB as Database
    participant Redis

    User->>FE: Duyệt danh sách / Tìm kiếm
    FE->>BE: GET /products?search=...&category=...

    BE->>Redis: Kiểm tra cache danh sách
    alt Cache Hit
        Redis-->>BE: Trả về kết quả
    else Cache Miss
        BE->>DB: Query sản phẩm (Active only)
        DB-->>BE: Data
        BE->>Redis: Lưu cache (TTL 10m)
    end
    BE-->>FE: Trả về trang sản phẩm
    FE-->>User: Hiển thị sản phẩm & bộ lọc
```

---

## Validation Rules

### Input Validation

```typescript
interface ProductCatalogValidation {
  name: {
    required: true;
    type: 'string';
    min_length: 5;
    max_length: 255;
  };
  basePrice: {
    type: 'number';
    min: 0;
  };
  sku: {
    required: true;
    unique: true;
  };
}
```

### Business Rule Validation

- **Rule 1:** SKU phải là duy nhất trên toàn hệ thống.
- **Rule 2:** Giá Sale không được lớn hơn giá gốc.
- **Rule 3:** Chỉ những sản phẩm ACTIVE mới được hiển thị phía khách hàng.

---

## Acceptance Criteria

- [ ] AC1: Có thể liệt kê sản phẩm với phân trang.
- [ ] AC2: Bộ lọc linh hoạt theo category và giá hoạt động đúng.
- [ ] AC3: Admin có thể CRUD sản phẩm và biến thể.
- [ ] AC4: Hệ thống Inventory cập nhật đúng khi có thay đổi.
- [ ] AC5: Sản phẩm sau khi xoá vẫn được lưu vết (soft delete).

---

## Labels

`feature` `product` `high-priority` `sprint-1` `backend` `frontend`

## Sprint

**Sprint 1** (Week 2)

## Estimated Effort

**40-50 hours**
