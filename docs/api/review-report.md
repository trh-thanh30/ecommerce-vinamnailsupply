# Review Report API Routes

`ReviewReport` là source of truth cho báo cáo review sai phạm. Notification `REVIEW_REPORTED` chỉ là side effect để admin biết có report mới.

## Endpoint Summary

| Method  | Endpoint                            | Auth        | Mô tả                        |
| :------ | :---------------------------------- | :---------- | :--------------------------- |
| `POST`  | `/review/:id/report`                | User login  | Tạo report cho review        |
| `GET`   | `/review-reports/admin`             | Admin/Staff | Lấy danh sách review reports |
| `GET`   | `/review-reports/admin/:id`         | Admin/Staff | Lấy chi tiết review report   |
| `PATCH` | `/review-reports/admin/:id/resolve` | Admin/Staff | Đánh dấu report đã xử lý     |
| `PATCH` | `/review-reports/admin/:id/reject`  | Admin/Staff | Từ chối report               |

## `POST /review/:id/report`

Request body:

```json
{
  "reason": "OFFENSIVE",
  "description": "Review có nội dung không phù hợp"
}
```

`reason` enum:

```txt
SPAM
OFFENSIVE
FAKE
IRRELEVANT
OTHER
```

Business rules:

- Review phải tồn tại.
- User phải đăng nhập.
- Một user chỉ được report một review một lần.
- Backend tạo `ReviewReport` trạng thái `PENDING`.
- Backend gửi notification `REVIEW_REPORTED` tới role `ADMIN`.

Success response:

```json
{
  "success": true,
  "data": {
    "reported": true,
    "report": {
      "id": "review-report-id",
      "review_id": "review-id",
      "reason": "OFFENSIVE",
      "status": "PENDING"
    },
    "notification_id": "notification-id"
  }
}
```

## `GET /review-reports/admin`

Query:

| Param              | Type     | Default      | Mô tả                                              |
| :----------------- | :------- | :----------- | :------------------------------------------------- |
| `page`             | `number` | `1`          | Trang hiện tại                                     |
| `limit`            | `number` | `10`         | Số item mỗi trang, tối đa `100`                    |
| `q`                | `string` | -            | Search description, review, product, user          |
| `status`           | `enum`   | -            | `PENDING`, `RESOLVED`, `REJECTED`                  |
| `reason`           | `enum`   | -            | `SPAM`, `OFFENSIVE`, `FAKE`, `IRRELEVANT`, `OTHER` |
| `review_id`        | `uuid`   | -            | Filter theo review                                 |
| `product_id`       | `uuid`   | -            | Filter theo product của review                     |
| `reporter_user_id` | `uuid`   | -            | Filter theo user đã report                         |
| `sort_by`          | `string` | `created_at` | `created_at`, `updated_at`, hoặc `status`          |
| `sort`             | `string` | `desc`       | `asc` hoặc `desc`                                  |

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

Mỗi item include:

- `reporter`
- `resolved_by`
- `review.customer`
- `review.product`

## `GET /review-reports/admin/:id`

Trả về chi tiết report, include thêm:

- `review.order_item`
- `review.review_images.asset`

## `PATCH /review-reports/admin/:id/resolve`

Request body:

```json
{
  "resolution_note": "Review removed after moderation"
}
```

Business rules:

- Chỉ xử lý report đang `PENDING`.
- Set `status = RESOLVED`.
- Set `resolved_by_id`, `resolved_at`, `resolution_note`.

## `PATCH /review-reports/admin/:id/reject`

Request body:

```json
{
  "resolution_note": "Report rejected after review"
}
```

Business rules:

- Chỉ xử lý report đang `PENDING`.
- Set `status = REJECTED`.
- Set `resolved_by_id`, `resolved_at`, `resolution_note`.

## FE Implementation Notes

- Admin list toàn bộ review dùng endpoint riêng: `GET /review/admin`.
- Admin moderation report dùng các endpoint trong file này: `GET /review-reports/admin`, `PATCH /resolve`, `PATCH /reject`.
- Notification `REVIEW_REPORTED` nên link admin tới report detail hoặc review detail, nhưng không thay thế dữ liệu từ `ReviewReport`.
- Khi build màn list review cho admin, dùng `docs/api/review.md`, mục `Admin review APIs`, làm contract chính.

## Error Cases

| HTTP  | Message                               | Ý nghĩa                                      |
| :---- | :------------------------------------ | :------------------------------------------- |
| `401` | Unauthorized                          | Chưa đăng nhập hoặc token lỗi                |
| `403` | Forbidden                             | Không đủ quyền admin/staff                   |
| `404` | `Review not found`                    | Review được report không tồn tại             |
| `404` | `Review report not found`             | Report không tồn tại                         |
| `409` | `Review already has a pending report` | User đang có report `PENDING` cho review này |
| `400` | `Review report already resolved`      | Report đã được xử lý                         |
