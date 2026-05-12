# Review API Routes

Tài liệu này mô tả chi tiết các endpoint của `review` module theo implementation hiện tại ở backend, để frontend có thể xử lý đúng request, response, điều kiện hiển thị và các case lỗi.

Lưu ý quan trọng:

- Base route của module là `/review`.
- Một số endpoint cần `Authorization: Bearer <access_token>`.
- Theo code backend hiện tại, review tạo mới đang được `auto approve`.
- Theo code backend hiện tại, API lấy danh sách review theo sản phẩm chỉ trả review có `is_approved = true`.
- Các response example trong tài liệu này mô tả payload chính. Khi đi qua `ResponseInterceptor`, backend bọc payload trong `{ "success": true, "data": ... }`.

---

## 1. Tổng quan endpoint

| Method   | Endpoint                           | Auth                         | Mô tả                                         |
| :------- | :--------------------------------- | :--------------------------- | :-------------------------------------------- |
| `POST`   | `/review`                          | Customer login               | Tạo review cho order item đã mua              |
| `GET`    | `/review/can-review/:orderItemId`  | Customer login               | Kiểm tra order item có còn quyền review không |
| `PATCH`  | `/review/:id`                      | Customer login               | Cập nhật review của chính customer            |
| `POST`   | `/review/:id/report`               | User login                   | Báo cáo review sai phạm cho admin             |
| `GET`    | `/review/product/:productId`       | Public / Optional user token | Lấy danh sách review của sản phẩm             |
| `GET`    | `/review/product/:productId/stats` | Public                       | Lấy stats rating của sản phẩm                 |
| `GET`    | `/review/admin`                    | Admin/Staff                  | Lấy toàn bộ review cho admin                  |
| `GET`    | `/review/admin/:id`                | Admin/Staff                  | Lấy chi tiết review cho admin                 |
| `PATCH`  | `/review/admin/:id/remove`         | Admin                        | Gỡ review khỏi storefront, giữ lại record     |
| `DELETE` | `/review/admin/:id`                | Admin                        | Xóa review từ admin                           |
| `PATCH`  | `/review/:id/approve`              | Admin                        | Approve review                                |
| `DELETE` | `/review/:id`                      | Admin                        | Xóa review                                    |

---

## 2. Data model FE cần quan tâm

### 2.1 Review record

Backend đang làm việc với các field chính sau:

```json
{
  "id": "uuid",
  "customer_id": "uuid",
  "product_id": "uuid",
  "order_item_id": "uuid",
  "rating": 5,
  "title": "Đóng gói ổn",
  "content": "Sản phẩm đúng mô tả",
  "images": ["https://cdn.example.com/reviews/review-1.jpg"],
  "is_verified": true,
  "is_approved": true,
  "edited_at": null,
  "created_at": "2026-04-14T10:00:00.000Z",
  "updated_at": "2026-04-14T10:00:00.000Z"
}
```

`edited_at` chỉ được set khi customer sửa nội dung review qua `PATCH /review/:id`. `updated_at` có thể thay đổi do moderation/admin action, nên FE không nên dùng `updated_at` để hiển thị badge “Updated”.

### 2.2 Review item khi gọi list theo product

API list theo product có include thêm:

```json
{
  "id": "uuid",
  "rating": 5,
  "title": "Đóng gói ổn",
  "content": "Sản phẩm đúng mô tả",
  "images": ["https://cdn.example.com/reviews/review-1.jpg"],
  "is_verified": true,
  "is_approved": true,
  "edited_at": null,
  "created_at": "2026-04-14T10:00:00.000Z",
  "updated_at": "2026-04-14T10:00:00.000Z",
  "has_pending_report_by_me": false,
  "customer": {
    "username": "customer_name"
  },
  "review_images": [
    {
      "id": "uuid",
      "asset_id": "uuid",
      "asset": {
        "path": "/uploads/reviews/review-1.jpg",
        "url": "https://cdn.example.com/uploads/reviews/review-1.jpg"
      }
    }
  ]
}
```

FE nên ưu tiên render ảnh từ `review_images[].asset.url`, fallback sang `review_images[].asset.path` nếu cần. Field `images` là mảng URL ảnh backend lưu kèm để tương thích và render nhanh.

### 2.3 Stats object

```json
{
  "avg_rating": 4.6,
  "review_count": 12,
  "rating_1_count": 0,
  "rating_2_count": 1,
  "rating_3_count": 2,
  "rating_4_count": 3,
  "rating_5_count": 6
}
```

Lưu ý:

- Stats chỉ được tính từ các review có `is_approved = true`.
- Vì create hiện auto-approve, review mới thường sẽ tác động stats ngay sau khi tạo.

---

## 3. Chi tiết từng endpoint

## 3.1 `POST /review`

### Mục đích

Tạo review mới cho một `order_item_id`.

### Auth

- Bắt buộc customer đã đăng nhập.

### Request body

Endpoint nhận `multipart/form-data`. FE có thể gửi asset id có sẵn trong field `images`, gửi file trực tiếp trong field `images`, hoặc kết hợp cả hai.

```json
{
  "product_id": "8a32dc3b-8f3f-4d6e-8a1d-c5b98d7d1f2b",
  "order_item_id": "95e0c9b5-4f7b-4d1d-a13a-9b343d7d9c5b",
  "rating": 5,
  "title": "Sản phẩm tốt",
  "content": "Đúng mô tả, giao nhanh",
  "images": ["asset-id-1", "asset-id-2"]
}
```

### Validate input

| Field           | Type                   | Required | Rule                                                                                            |
| :-------------- | :--------------------- | :------- | :---------------------------------------------------------------------------------------------- |
| `product_id`    | `string`               | Có       | Phải là UUID                                                                                    |
| `order_item_id` | `string`               | Có       | Phải là UUID                                                                                    |
| `rating`        | `number`               | Có       | Integer từ `1` đến `5`                                                                          |
| `title`         | `string`               | Không    | Tùy chọn                                                                                        |
| `content`       | `string`               | Không    | Tùy chọn                                                                                        |
| `images`        | `string[]` hoặc file[] | Không    | Asset id dạng JSON string/comma string/string array, hoặc file upload. File upload tối đa 5 ảnh |

### Business rules backend

Backend sẽ kiểm tra lần lượt:

1. `order_item_id` có tồn tại không.
2. `order_item` có thuộc customer đang đăng nhập không.
3. Order có status `DELIVERED` không.
4. `order_item` đã có review chưa.
5. `order_item` có phải item của product thường không.
6. `dto.product_id` có khớp `order_item.product_id` không.
7. Customer đã từng review product này chưa.

Nếu hợp lệ:

1. Backend tạo review.
2. Backend set:
   - `is_verified = true`
   - `is_approved = true`
3. Backend lưu đồng thời:
   - `images` là mảng URL ảnh đã được enrich từ asset
   - `review_images` là relation tới bảng asset
4. Backend tính lại stats của product.

### Success response

Backend trả về object review vừa tạo. Ví dụ:

```json
{
  "id": "review-id",
  "customer_id": "customer-id",
  "product_id": "product-id",
  "order_item_id": "order-item-id",
  "rating": 5,
  "title": "Sản phẩm tốt",
  "content": "Đúng mô tả, giao nhanh",
  "images": ["https://cdn.example.com/reviews/review-1.jpg"],
  "is_verified": true,
  "is_approved": true,
  "created_at": "2026-04-14T10:00:00.000Z",
  "updated_at": "2026-04-14T10:00:00.000Z"
}
```

### Error cases FE cần xử lý

| HTTP  | Message thường gặp                             | Ý nghĩa                                  |
| :---- | :--------------------------------------------- | :--------------------------------------- |
| `401` | Unauthorized                                   | Chưa đăng nhập hoặc token lỗi            |
| `404` | `Order item not found`                         | `order_item_id` không tồn tại            |
| `403` | `This order item does not belong to you`       | Order item không thuộc customer hiện tại |
| `400` | `Cannot review: ORDER_NOT_DELIVERED`           | Order item chưa thuộc đơn đã giao        |
| `400` | `Cannot review: ALREADY_REVIEWED`              | Item này đã review rồi                   |
| `400` | `Only product order items can be reviewed`     | Không phải item sản phẩm thường          |
| `400` | `Review product does not match the order item` | FE gửi sai `product_id`                  |

### FE flow đề xuất

1. Từ lịch sử đơn hàng, lấy `order_item_id` và `product_id`.
2. Gọi `GET /review/can-review/:orderItemId` trước để quyết định hiển thị nút review.
3. Nếu `canReview = true`, mở form review.
4. Nếu cần, upload ảnh trước để lấy `asset_id`, hoặc gửi file trực tiếp qua `multipart/form-data`.
5. Submit `POST /review`.
6. Sau khi thành công:
   - refresh danh sách review của product
   - refresh stats của product
   - disable nút review cho order item đó

---

## 3.2 `GET /review/can-review/:orderItemId`

### Mục đích

Kiểm tra nhanh một `order_item` còn có thể review hay không.

### Auth

- Bắt buộc customer đã đăng nhập.

### Path params

| Param         | Type     | Required | Mô tả               |
| :------------ | :------- | :------- | :------------------ |
| `orderItemId` | `string` | Có       | UUID của order item |

### Success response

Case có thể review:

```json
{
  "canReview": true,
  "mode": "create"
}
```

Case có thể dùng order item mới hơn để cập nhật review cũ của cùng product:

```json
{
  "canReview": true,
  "mode": "edit",
  "review": {
    "id": "review-id",
    "product_id": "product-id",
    "order_item_id": "old-order-item-id",
    "rating": 5,
    "review_images": []
  }
}
```

Case không thể review:

```json
{
  "canReview": false,
  "reason": "ALREADY_REVIEWED"
}
```

### Logic backend hiện tại

Backend đang kiểm tra:

1. `order_item` có tồn tại không.
2. `order_item` có thuộc customer hiện tại không.
3. Order phải có status `DELIVERED`.
4. Order item phải là product item, tức có `product_id`.
5. Nếu customer đã từng review product này:
   - trả `ALREADY_REVIEWED` nếu đang check chính order item đó hoặc order item cũ hơn/bằng order item đã review
   - trả `canReview = true`, `mode = edit`, kèm review hiện tại nếu order item mới hơn review cũ

Lưu ý:

- FE không nên tự suy luận thêm điều kiện ngoài response của API này, trừ khi muốn chặn UI theo business riêng.

### Error cases

| HTTP  | Message                                  | Ý nghĩa                        |
| :---- | :--------------------------------------- | :----------------------------- |
| `401` | Unauthorized                             | Chưa đăng nhập                 |
| `404` | `Order item not found`                   | Không có order item            |
| `403` | `This order item does not belong to you` | Không phải order item của user |

### FE usage

- Dùng để show hoặc hide nút `Viết đánh giá`.
- Nếu `reason = ALREADY_REVIEWED`, FE nên disable action và hiển thị trạng thái “Đã đánh giá”.

---

## 3.3 `PATCH /review/:id`

### Mục đích

Cập nhật review của chính customer đã tạo review đó.

### Auth

- Bắt buộc customer đã đăng nhập.

### Path params

| Param | Type     | Required | Mô tả     |
| :---- | :------- | :------- | :-------- |
| `id`  | `string` | Có       | Review id |

### Request body

Endpoint nhận `multipart/form-data`. Có thể gửi field text và file `images` giống `POST /review`.

Tất cả field đều optional:

```json
{
  "order_item_id": "newer-order-item-id",
  "rating": 4,
  "title": "Cập nhật tiêu đề",
  "content": "Cập nhật nội dung",
  "images": ["asset-id-3", "asset-id-4"]
}
```

### Validate input

| Field           | Type                   | Required | Rule                                                                                            |
| :-------------- | :--------------------- | :------- | :---------------------------------------------------------------------------------------------- |
| `order_item_id` | `string`               | Không    | UUID order item mới hơn của cùng product                                                        |
| `rating`        | `number`               | Không    | Integer từ `1` đến `5`                                                                          |
| `title`         | `string`               | Không    | Tùy chọn                                                                                        |
| `content`       | `string`               | Không    | Tùy chọn                                                                                        |
| `images`        | `string[]` hoặc file[] | Không    | Asset id dạng JSON string/comma string/string array, hoặc file upload. File upload tối đa 5 ảnh |

### Business rules backend

1. Backend tìm review theo `id`.
2. Kiểm tra review có thuộc customer hiện tại không.
3. Nếu có `order_item_id`, backend kiểm tra order item:
   - thuộc customer hiện tại
   - order status là `DELIVERED`
   - là product item
   - cùng `product_id` với review hiện tại
   - mới hơn order item đang gắn với review hiện tại
4. Nếu có `images` hoặc file ảnh upload, backend sẽ:
   - normalize và dedupe danh sách asset id
   - replace toàn bộ `review_images` cũ bằng danh sách mới
   - cập nhật thêm field `images` bằng URL ảnh
5. Nếu review đang `is_approved = true` và FE đổi `rating`, backend sẽ tính lại stats của product.

### Success response

Backend trả về review sau khi update.

### Error cases

| HTTP  | Message                              | Ý nghĩa                                    |
| :---- | :----------------------------------- | :----------------------------------------- |
| `401` | Unauthorized                         | Chưa đăng nhập                             |
| `404` | `Review not found`                   | Review không tồn tại                       |
| `403` | `Not your review`                    | Review không thuộc customer hiện tại       |
| `400` | `Cannot review: ORDER_NOT_DELIVERED` | Order item mới chưa delivered              |
| `400` | `Cannot review: ALREADY_REVIEWED`    | Order item không mới hơn hoặc đã được dùng |

### FE lưu ý

- Nếu user sửa ảnh, FE nên gửi full danh sách ảnh mới trong `images`, không chỉ gửi phần delta.
- Nếu không muốn đổi ảnh, có thể bỏ field `images`.

---

## 3.4 `POST /review/:id/report`

### Mục đích

Báo cáo review có dấu hiệu sai phạm. Backend tạo bản ghi `ReviewReport` làm source of truth, đồng thời tạo notification loại `REVIEW_REPORTED` gửi tới admin.

Chi tiết lifecycle report xem thêm: `docs/api/review-report.md`.

### Auth

- Bắt buộc user đã đăng nhập.

### Path params

| Param | Type     | Required | Mô tả     |
| :---- | :------- | :------- | :-------- |
| `id`  | `string` | Có       | Review id |

### Request body

```json
{
  "reason": "OFFENSIVE",
  "description": "Review có nội dung không phù hợp"
}
```

### Validate input

| Field         | Type     | Required | Rule                                                    |
| :------------ | :------- | :------- | :------------------------------------------------------ |
| `reason`      | `string` | Có       | `SPAM`, `OFFENSIVE`, `FAKE`, `IRRELEVANT`, hoặc `OTHER` |
| `description` | `string` | Không    | Tối đa 1000 ký tự                                       |

### Success response

```json
{
  "reported": true,
  "report": {
    "id": "review-report-id",
    "status": "PENDING"
  },
  "notification_id": "notification-id"
}
```

### Metadata notification gửi admin

Notification sẽ có:

- `type = REVIEW_REPORTED`
- `source = SYSTEM`
- `scope = ROLE`
- `target_roles = [ADMIN]`
- `metadata` gồm `review_report_id`, `review_id`, `product_id`, `product_name`, `product_slug`, `review_author_customer_id`, `review_author_username`, `reporter_user_id`, `reporter_email`, `reason`

### Error cases

| HTTP  | Message                               | Ý nghĩa                                      |
| :---- | :------------------------------------ | :------------------------------------------- |
| `401` | Unauthorized                          | Chưa đăng nhập hoặc token lỗi                |
| `404` | `Review not found`                    | Review được báo cáo không tồn tại            |
| `409` | `Review already has a pending report` | User đang có report `PENDING` cho review này |

---

## 3.5 `GET /review/product/:productId`

### Mục đích

Lấy danh sách review của một product theo phân trang.

### Auth

- Public.
- Nếu request có `Authorization: Bearer <access_token>`, backend trả trạng thái report pending của user hiện tại trong `has_pending_report_by_me`.

### Path params

| Param       | Type     | Required | Mô tả      |
| :---------- | :------- | :------- | :--------- |
| `productId` | `string` | Có       | Product id |

### Query params

| Param     | Type     | Default      | Mô tả                        |
| :-------- | :------- | :----------- | :--------------------------- |
| `page`    | `number` | `1`          | Trang hiện tại               |
| `limit`   | `number` | `10`         | Số item mỗi trang            |
| `rating`  | `number` | -            | Filter rating từ `1` đến `5` |
| `sort_by` | `string` | `created_at` | `created_at` hoặc `rating`   |
| `sort`    | `string` | `desc`       | `asc` hoặc `desc`            |

Backend sẽ ép:

- `page >= 1`
- `limit >= 1`

### Success response

```json
{
  "items": [
    {
      "id": "review-id",
      "rating": 5,
      "title": "Sản phẩm tốt",
      "content": "Đúng mô tả",
      "images": ["https://cdn.example.com/reviews/review-1.jpg"],
      "is_verified": true,
      "is_approved": true,
      "has_pending_report_by_me": true,
      "created_at": "2026-04-14T10:00:00.000Z",
      "updated_at": "2026-04-14T10:00:00.000Z",
      "customer": {
        "username": "customer_name"
      },
      "review_images": [
        {
          "id": "review-image-id",
          "asset_id": "asset-id-1",
          "asset": {
            "path": "/uploads/reviews/review-1.jpg",
            "url": "https://cdn.example.com/uploads/reviews/review-1.jpg"
          }
        }
      ]
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "last_page": 1
  }
}
```

### Logic backend hiện tại

- Chỉ lấy review đã duyệt: `is_approved = true`.
- Sắp xếp mặc định review mới nhất trước: `created_at desc`.
- Có include `customer.username`.
- Có include `review_images.asset` đã enrich `url`.
- Nếu có user token, mỗi item có `has_pending_report_by_me = true` khi user hiện tại đang có report `PENDING` cho review đó.
- Có hỗ trợ filter `rating` và sort theo `created_at` hoặc `rating`.

### FE lưu ý

- API public đã filter `is_approved = true`, FE không cần tự lọc lại trừ khi muốn phòng thủ với dữ liệu cũ/cache.
- FE nên dùng `has_pending_report_by_me` để đổi nút `Report` thành `Reported` sau khi reload trang. Nếu không login, field này mặc định là `false`.
- Với ảnh review, dùng `review_images[].asset.url` để hiển thị thumbnail/full image; fallback sang `path` nếu backend cũ chưa enrich URL.
- `meta.last_page` được tính bằng `Math.ceil(total / limit)`.

---

## 3.6 `GET /review/product/:productId/stats`

### Mục đích

Lấy thống kê rating đã được aggregate ở bảng product.

### Auth

- Public.

### Success response

```json
{
  "avg_rating": 4.6,
  "review_count": 12,
  "rating_1_count": 0,
  "rating_2_count": 1,
  "rating_3_count": 2,
  "rating_4_count": 3,
  "rating_5_count": 6
}
```

### Error cases

| HTTP  | Message             | Ý nghĩa               |
| :---- | :------------------ | :-------------------- |
| `404` | `Product not found` | Product không tồn tại |

### FE usage

- Dùng cho summary block ở trang chi tiết sản phẩm:
  - average rating
  - total review count
  - breakdown theo từng mức sao

---

## 3.7 `PATCH /review/:id/approve`

### Mục đích

Approve review bằng tài khoản admin.

### Auth

- Bắt buộc đăng nhập.
- Phải có role `ADMIN`.

### Success response

Backend trả về review sau khi set `is_approved = true`.

### Error cases

| HTTP  | Message                   | Ý nghĩa                     |
| :---- | :------------------------ | :-------------------------- |
| `401` | Unauthorized              | Chưa đăng nhập              |
| `403` | Forbidden                 | Không phải admin            |
| `404` | `Review not found`        | Review không tồn tại        |
| `400` | `Review already approved` | Review đã approved từ trước |

### Logic backend

1. Tìm review theo id.
2. Nếu chưa approved thì update `is_approved = true`.
3. Tính lại stats product từ toàn bộ review approved.

Lưu ý:

- Với implementation hiện tại, `POST /review` đã auto-approve nên endpoint này chủ yếu hữu ích nếu dữ liệu review được tạo theo cách khác hoặc team đổi flow moderation sau này.

---

## 3.8 `DELETE /review/:id`

### Mục đích

Admin xóa review.

### Auth

- Bắt buộc đăng nhập.
- Phải có role `ADMIN`.

### Success response

Backend trả về object review đã bị xóa.

### Error cases

| HTTP  | Message            | Ý nghĩa              |
| :---- | :----------------- | :------------------- |
| `401` | Unauthorized       | Chưa đăng nhập       |
| `403` | Forbidden          | Không phải admin     |
| `404` | `Review not found` | Review không tồn tại |

### Logic backend

1. Tìm review theo id.
2. Xóa review trong transaction.
3. Nếu review trước đó có `is_approved = true`, backend tính lại stats của product.

---

## 4. Luồng frontend đề xuất

## 4.0 Admin review APIs

### `GET /review/admin`

Lấy danh sách toàn bộ review cho admin/staff.

Query hỗ trợ:

| Param         | Type      | Default | Mô tả                                       |
| :------------ | :-------- | :------ | :------------------------------------------ |
| `page`        | `number`  | `1`     | Trang hiện tại                              |
| `limit`       | `number`  | `10`    | Số item mỗi trang, tối đa `100`             |
| `q`           | `string`  | -       | Search trong title/content/product/customer |
| `rating`      | `number`  | -       | Filter rating từ `1` đến `5`                |
| `is_approved` | `boolean` | -       | Filter trạng thái approve                   |
| `is_verified` | `boolean` | -       | Filter verified purchase                    |
| `product_id`  | `uuid`    | -       | Filter theo product                         |
| `customer_id` | `uuid`    | -       | Filter theo customer                        |
| `sort_by`     | `string`  | -       | `created_at`, `updated_at`, hoặc `rating`   |
| `sort`        | `string`  | `desc`  | `asc` hoặc `desc`                           |

Response:

```json
{
  "success": true,
  "data": {
    "items": [],
    "meta": {
      "total": 0,
      "page": 1,
      "limit": 10,
      "last_page": 0
    }
  }
}
```

Mỗi item include `customer`, `product`, `order_item`, và `review_images`.

### `GET /review/admin/:id`

Lấy chi tiết một review cho admin/staff. Response include đầy đủ context giống item trong list.

### `PATCH /review/admin/:id/remove`

Gỡ review khỏi storefront mà không hard delete row `Review`.

Backend:

- Set `is_approved = false`.
- Tính lại stats product nếu review trước đó đang approved.
- Giữ lại unique constraints của review, nên customer không tạo lại review mới cho cùng product/order item.
- Gửi notification `REVIEW_HIDDEN` cho user sở hữu review nếu customer có liên kết `user_id`.
- Nếu review đã `is_approved = false`, endpoint trả về review hiện tại và không throw lỗi.

Endpoint này phù hợp cho moderation flow `Hide & Resolve` của review report.

### `DELETE /review/admin/:id`

Xóa review từ admin. API dùng chung business logic với `DELETE /review/:id`: nếu review đã approved thì backend tính lại stats product.

## 4.1 Luồng hiển thị nút viết review trong trang đơn hàng

1. FE render danh sách order item.
2. Với mỗi item, gọi `GET /review/can-review/:orderItemId` hoặc gọi khi user mở action.
3. Nếu response là:

```json
{
  "canReview": true,
  "mode": "create"
}
```

thì show CTA `Viết đánh giá`.

4. Nếu response là:

```json
{
  "canReview": true,
  "mode": "edit",
  "review": {
    "id": "review-id"
  }
}
```

thì show CTA cập nhật review hiện tại bằng order item mới hơn.

5. Nếu response là:

```json
{
  "canReview": false,
  "reason": "ALREADY_REVIEWED"
}
```

thì disable CTA hoặc đổi label thành `Đã đánh giá`.

## 4.2 Luồng submit review

1. FE có thể upload ảnh trước sang asset service để lấy `asset_id`, hoặc gửi file trực tiếp trong field `images`.
2. Gửi `POST /review` dạng `multipart/form-data` với `product_id`, `order_item_id`, `rating`, `title`, `content`, và `images`.
3. Nếu thành công:
   - đóng modal/form
   - refetch review list
   - refetch stats
   - cập nhật UI order history

## 4.3 Luồng edit review

1. Lấy `review.id`.
2. Prefill form bằng dữ liệu review hiện tại.
3. Nếu flow từ `canReview.mode = edit`, gửi thêm `order_item_id` mới để backend chuyển review sang lần mua mới hơn.
4. Nếu user đổi ảnh:
   - upload ảnh mới để lấy asset id, hoặc gửi file trực tiếp
   - gửi full danh sách ảnh cuối cùng trong `images`; nếu muốn xóa hết ảnh thì gửi `images` rỗng và không gửi file
5. Gọi `PATCH /review/:id` dạng `multipart/form-data`.
6. Nếu có đổi `rating`, FE nên refetch stats để đồng bộ UI.

## 4.4 Luồng render trang product detail

1. Gọi `GET /review/product/:productId/stats`.
2. Gọi `GET /review/product/:productId?page=1&limit=10`.
3. Render:
   - average rating
   - total review count
   - breakdown 1-5 sao
   - list review
   - phân trang

Khuyến nghị:

- API public đã filter `is_approved = true`, FE chỉ cần render danh sách trả về.

---

## 5. Các reason/code FE nên map

### `canReview` reason

| Value                 | FE action gợi ý                                   |
| :-------------------- | :------------------------------------------------ |
| `ALREADY_REVIEWED`    | Disable nút review, show trạng thái “Đã đánh giá” |
| `ORDER_NOT_DELIVERED` | Disable nút review tới khi đơn hàng delivered     |
| `NOT_PRODUCT_ITEM`    | Ẩn chức năng review với item không phải product   |

### Error message thường gặp

| Message                                        | FE action gợi ý                                   |
| :--------------------------------------------- | :------------------------------------------------ |
| `Order item not found`                         | Báo dữ liệu đơn hàng không hợp lệ                 |
| `This order item does not belong to you`       | Chặn thao tác, yêu cầu đăng nhập đúng tài khoản   |
| `Cannot review: ORDER_NOT_DELIVERED`           | Disable CTA, chỉ cho review khi đơn đã giao       |
| `Cannot review: ALREADY_REVIEWED`              | Hiển thị toast “Bạn đã đánh giá sản phẩm này rồi” |
| `Only product order items can be reviewed`     | Ẩn chức năng review với item không hỗ trợ         |
| `Review product does not match the order item` | Log lỗi FE mapping sai product/order item         |
| `Review not found`                             | Refresh lại dữ liệu trước khi thao tác tiếp       |
| `Not your review`                              | Chặn sửa review không thuộc user                  |
| `Review already approved`                      | Với admin, chỉ cần reload state                   |

---

## 6. Ghi chú triển khai

- Doc này mô tả đúng code backend hiện tại tại `apps/api/src/module/review/review.controller.ts` và `apps/api/src/module/review/review.service.ts`.
- Nếu team đổi business rule sau này như:
  - chỉ cho review khi order `DELIVERED`
  - review mới cần moderation trước khi public
  - list API chỉ trả review approved

thì cần cập nhật lại tài liệu này và cả flow phía FE.
