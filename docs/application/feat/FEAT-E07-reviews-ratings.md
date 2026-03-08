# [Feature] FEAT-E07: Product Reviews & Ratings

## Goal

Xây dựng hệ thống đánh giá và nhận xét sản phẩm để tăng tính tin cậy và minh bạch cho nền tảng. Feature này cho phép khách hàng đã mua hàng (Verified Purchase) để lại đánh giá (rating 1-5 sao), nội dung văn bản và hình ảnh thực tế, đồng thời cung cấp công cụ kiểm duyệt cho Admin.

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Khách hàng thiếu tin tưởng vào sản phẩm         │
│     - Không biết chất lượng thực tế của món hàng.               │
│     - Impact: Tỷ lệ chuyển đổi thấp, rủi ro khách hàng rời đi.  │
│                                                                │
│  ❌ Problem 2: Không có kênh phản hồi công khai                │
│     - Khách hàng không thể đóng góp ý kiến để shop cải thiện.  │
│     - Impact: Thương hiệu khó phát triển và tối ưu sản phẩm.    │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E07                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Verified Purchase badge tăng độ uy tín.        │
│  ✅ Solution 2: Hỗ trợ đính kèm hình ảnh thực tế (User-Gen Content).│
│  ✅ Solution 3: Hệ thống kiểm duyệt (Moderation) ngăn chặn spam.│
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Gửi đánh giá kèm rating (1-5), nội dung và danh sách ảnh.
  - Hiển thị trung bình rating và thống kê số lượng reviews trên trang sản phẩm.
  - Đánh dấu "Verified Purchase" cho các review từ người dùng đã mua sản phẩm đó.
  - Hệ thống kiểm duyệt nội dung của Admin (Duyệt/Ẩn review).
  - Nút "Helpful" cho người dùng khác bình chọn review hữu ích.

- **Không bao gồm:**
  - Trả lời review của khách hàng (Reply - Phase 2).
  - Hệ thống báo cáo (Report) review vi phạm phía user.

---

## Dependencies

- Depends on: FEAT-E05 (Order Mgmt - Phải mua hàng mới được review).
- Blocks: FEAT-E09 (Admin Analytics - Báo cáo chất lượng sản phẩm).

---

## Data Model

### Review Schema

```prisma
model Review {
  id              String   @id @default(uuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  orderItemId     String   @unique // Đảm bảo 1 item chỉ được review 1 lần
  orderItem       OrderItem @relation(fields: [orderItemId], references: [id])

  rating          Int      // 1 đến 5
  title           String?
  content         String?  @db.Text
  images          String[]

  isVerified      Boolean  @default(false)
  isApproved      Boolean  @default(true) // Có thể đổi thành false nếu cần kiểm duyệt trước

  helpfulCount    Int      @default(0)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

---

## API Endpoints

### Public & User Endpoints

| Method | Endpoint                       | Mô tả                 | Auth   |
| ------ | ------------------------------ | --------------------- | ------ |
| GET    | `/api/v1/products/:id/reviews` | Xem danh sách reviews | Public |
| POST   | `/api/v1/products/:id/reviews` | Gửi review mới        | Bearer |
| POST   | `/api/v1/reviews/:id/helpful`  | Bình chọn "Hữu ích"   | Bearer |

### Admin Endpoints

| Method | Endpoint                            | Mô tả                   | Auth  |
| ------ | ----------------------------------- | ----------------------- | ----- |
| GET    | `/api/v1/admin/reviews`             | Thống kê tất cả reviews | Admin |
| PATCH  | `/api/v1/admin/reviews/:id/approve` | Duyệt/Ẩn review         | Admin |

---

## Business Logic & User Flow

### Review Submission Flow

```mermaid
sequenceDiagram
    participant User
    participant BE as API Service
    participant DB as Database

    User->>BE: POST /products/:id/reviews
    BE->>DB: Kiểm tra: User đã mua sản phẩm này và Order = DELIVERED?
    DB-->>BE: Order Status

    alt Eligible
        BE->>DB: Tạo Review record (isVerified = true)
        BE->>DB: Tính toán lại avgRating của Product
        BE-->>User: Gửi review thành công
    else Not Eligible
        BE-->>User: Lỗi "Bạn phải mua hàng để đánh giá"
    end
```

---

## Validation Rules

### Input Validation

- **Rating:** Phải là số nguyên từ 1 đến 5.
- **Content:** Tối đa 2000 ký tự.
- **Images:** Tối đa 5 ảnh, định dạng JPG/PNG.

### Business Rules

- **Restriction:** Chỉ cho phép review khi đơn hàng tương ứng đã ở trạng thái `DELIVERED`.
- **Uniqueness:** Mỗi `orderItemId` chỉ được phép gắn với một bản ghi `Review` duy nhất.

---

## Acceptance Criteria

- [ ] AC1: Rating trung bình của sản phẩm hiển thị chính xác.
- [ ] AC2: Review của khách đã nhận hàng hiển thị nhãn "Verified Purchase".
- [ ] AC3: Ảnh đính kèm trong review có thể xem ở chế độ fullscreen (lightbox).
- [ ] AC4: Admin có thể ẩn những review có ngôn từ không phù hợp.
- [ ] AC5: Hệ thống chống spam review (giới hạn tần suất gửi).

---

## Labels

`feature` `review` `rating` `sprint-4` `backend` `frontend`

## Sprint

**Sprint 4** (Week 5)

## Estimated Effort

**30-40 hours**
