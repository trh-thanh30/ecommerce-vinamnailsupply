# Dashboard API Routes

Tài liệu này mô tả chi tiết các endpoint của `dashboard` module theo implementation hiện tại ở backend, để frontend có thể gọi API đúng cách và map dữ liệu đúng nghĩa.

Lưu ý quan trọng:

- Base route của module là `/dashboard`.
- Tất cả endpoint trong module này dành cho dashboard quản trị.
- Controller đang gắn `@Roles([ADMIN, STAFF])`, nên FE cần gửi access token của admin hoặc staff.
- Các API hiện tại không trả pagination object chuẩn; phần lớn dùng `limit`.

---

## 1. Tổng quan endpoint

| Method | Endpoint                   | Auth        | Mô tả                                         |
| :----- | :------------------------- | :---------- | :-------------------------------------------- |
| `GET`  | `/dashboard/stats`         | Admin/Staff | Lấy 4 metric tổng quan theo kỳ                |
| `GET`  | `/dashboard/chart`         | Admin/Staff | Lấy dữ liệu biểu đồ theo khoảng thời gian     |
| `GET`  | `/dashboard/low-stock`     | Admin/Staff | Lấy danh sách item sắp hết hàng               |
| `GET`  | `/dashboard/recent-orders` | Admin/Staff | Lấy đơn hàng gần đây                          |
| `GET`  | `/dashboard/top-products`  | Admin/Staff | Lấy top sản phẩm theo doanh thu hoặc số lượng |
| `GET`  | `/dashboard/activity-log`  | Admin/Staff | Lấy activity log của admin                    |

---

## 2. Auth và header

FE cần gửi:

```http
Authorization: Bearer <access_token>
```

Nếu token hết hạn hoặc user không có quyền phù hợp, FE cần xử lý:

- `401 Unauthorized`
- `403 Forbidden`

---

## 3. Chi tiết từng endpoint

## 3.1 `GET /dashboard/stats`

### Mục đích

Lấy 4 card số liệu tổng quan của dashboard:

- `Total Revenue`
- `Total Orders`
- `New Customers`
- `New Active Products`

### Query params

| Param    | Type     | Default | Allowed                        |
| :------- | :------- | :------ | :----------------------------- |
| `period` | `string` | `month` | `day`, `week`, `month`, `year` |

### Ví dụ request

```http
GET /dashboard/stats?period=month
```

### Logic backend

Backend chia làm 2 kỳ:

1. Kỳ hiện tại
2. Kỳ liền trước

Ví dụ:

- `period=day`: hôm nay vs hôm qua
- `period=week`: tuần này vs tuần trước
- `period=month`: tháng này vs tháng trước
- `period=year`: năm nay vs năm trước

Các metric được tính như sau:

- `Total Revenue`: tổng `order.total_amount` của các đơn không bị `CANCELLED` trong kỳ
- `Total Orders`: số đơn không bị `CANCELLED` trong kỳ
- `New Customers`: số customer được tạo trong kỳ
- `New Active Products`: số product `ACTIVE` được tạo trong kỳ

Lưu ý:

- `New Customers` không phải tổng số customer hiện tại.
- `New Active Products` không phải tổng số product active hiện tại.

### Success response

```json
{
  "period": "month",
  "stats": [
    {
      "title": "Total Revenue",
      "value": 1250000,
      "trend": "up",
      "trendValue": "12.5%",
      "trendLabel": "vs last period",
      "suffix": ""
    },
    {
      "title": "Total Orders",
      "value": 42,
      "trend": "down",
      "trendValue": "8.0%",
      "trendLabel": "vs last period",
      "suffix": ""
    },
    {
      "title": "New Customers",
      "value": 10,
      "trend": "up",
      "trendValue": "100%",
      "trendLabel": "vs previous period",
      "suffix": ""
    },
    {
      "title": "New Active Products",
      "value": 3,
      "trend": "up",
      "trendValue": "50.0%",
      "trendLabel": "vs last period",
      "suffix": ""
    }
  ]
}
```

### Error cases

| HTTP  | Message                    | Ý nghĩa                                   |
| :---- | :------------------------- | :---------------------------------------- |
| `400` | `Invalid dashboard period` | `period` không nằm trong danh sách hợp lệ |
| `401` | Unauthorized               | Chưa đăng nhập hoặc token lỗi             |
| `403` | Forbidden                  | Không có quyền admin/staff                |

### FE flow đề xuất

1. Khi load dashboard overview, gọi `GET /dashboard/stats?period=month`.
2. Khi user đổi filter kỳ, refetch endpoint này.
3. Dùng `stats[]` để render card; không hardcode index nếu FE muốn an toàn, nên map theo `title`.

---

## 3.2 `GET /dashboard/chart`

### Mục đích

Lấy dữ liệu time-series để render biểu đồ dashboard.

### Query params

| Param       | Type     | Required | Allowed                | Mô tả              |
| :---------- | :------- | :------- | :--------------------- | :----------------- |
| `from`      | `string` | Có       | ISO date/time          | Mốc bắt đầu        |
| `to`        | `string` | Có       | ISO date/time          | Mốc kết thúc       |
| `precision` | `string` | Không    | `hour`, `day`, `month` | Độ chi tiết bucket |

### Ví dụ request

```http
GET /dashboard/chart?from=2026-04-01&to=2026-04-14&precision=day
```

### Validate backend

Backend kiểm tra:

1. `from` và `to` phải được truyền lên
2. `from` và `to` phải parse được thành date hợp lệ
3. `from <= to`
4. `precision` phải thuộc danh sách hợp lệ

### Logic backend

Chart data được tính theo khoảng `[from, to]`.

Backend gom bucket theo `precision`:

- `hour` -> format `YYYY-MM-DD HH:00`
- `day` -> format `YYYY-MM-DD`
- `month` -> format `YYYY-MM`

Các field trong từng bucket:

- `revenue`: tổng `total_amount` của order không bị `CANCELLED`
- `orders`: số order không bị `CANCELLED`
- `customers`: số customer mới tạo trong bucket
- `products`: số product active mới tạo trong bucket

Phần `summary`:

- `totalRevenue`: tổng revenue trong toàn bộ range
- `totalOrders`: tổng số order trong range
- `latestCustomerCount`: tổng số customer hiện tại toàn hệ thống
- `latestProductCount`: tổng số product active hiện tại toàn hệ thống

### Success response

```json
{
  "range": {
    "from": "2026-04-01T00:00:00.000Z",
    "to": "2026-04-14T00:00:00.000Z",
    "precision": "day"
  },
  "data": [
    {
      "date": "2026-04-01",
      "revenue": 200000,
      "orders": 4,
      "customers": 2,
      "products": 0
    },
    {
      "date": "2026-04-02",
      "revenue": 350000,
      "orders": 7,
      "customers": 1,
      "products": 1
    }
  ],
  "summary": {
    "totalRevenue": 550000,
    "totalOrders": 11,
    "latestCustomerCount": 120,
    "latestProductCount": 48
  }
}
```

### Error cases

| HTTP  | Message                                            | Ý nghĩa                |
| :---- | :------------------------------------------------- | :--------------------- |
| `400` | `` `from` and `to` are required ``                 | Thiếu query param      |
| `400` | `Invalid from/to date`                             | Date không parse được  |
| `400` | `` `from` must be earlier than or equal to `to` `` | Range sai              |
| `400` | `Invalid chart precision`                          | Precision không hợp lệ |
| `401` | Unauthorized                                       | Chưa đăng nhập         |
| `403` | Forbidden                                          | Không có quyền         |

### FE flow đề xuất

1. Khi load dashboard, chọn range mặc định, ví dụ:
   - 7 ngày gần nhất -> `precision=day`
   - hôm nay -> `precision=hour`
   - 12 tháng gần nhất -> `precision=month`
2. Gọi endpoint chart.
3. Dùng `data[]` để render series.
4. Dùng `summary` để render số tổng ngay cạnh biểu đồ nếu cần.

### FE lưu ý

- Backend đã fill sẵn bucket rỗng, nên FE không cần tự vá ngày thiếu.
- Với `precision=hour`, FE nên dùng range ngắn; nếu range quá dài sẽ tạo quá nhiều điểm dữ liệu.

---

## 3.3 `GET /dashboard/low-stock`

### Mục đích

Lấy danh sách inventory đang low stock hoặc out of stock.

### Query params

| Param   | Type     | Default | Mô tả           |
| :------ | :------- | :------ | :-------------- |
| `limit` | `number` | `5`     | Số item cần lấy |

### Validate backend

- `limit` phải là số dương
- Backend cap tối đa `100`

### Logic backend

Backend chỉ xét inventory:

- `is_tracking = true`
- có product chưa bị xóa mềm hoặc variant chưa bị xóa mềm

Sau đó backend:

1. sort theo `quantity asc`, rồi `updated_at asc`
2. lấy trước một tập dữ liệu bằng `take = limit * 3`
3. filter tiếp các item có `quantity <= min_quantity`
4. cắt về đúng `limit`

Lưu ý:

- Đây là low-stock theo inventory record, không phải chỉ product gốc; có thể bao gồm variant.
- `status` trả về:
  - `OUT_OF_STOCK` nếu `quantity <= 0`
  - `CRITICAL` nếu `quantity > 0` nhưng vẫn `<= min_quantity`

### Success response

```json
{
  "products": [
    {
      "name": "Tui Xach - Mau Do / Size M",
      "sku": "BAG-RED-M",
      "stock": 0,
      "minStock": 5,
      "status": "OUT_OF_STOCK",
      "image": "/uploads/products/bag-red.jpg"
    },
    {
      "name": "Tui Xach Da",
      "sku": "BAG-001",
      "stock": 2,
      "minStock": 10,
      "status": "CRITICAL",
      "image": "/uploads/products/bag-001.jpg"
    }
  ]
}
```

### Error cases

| HTTP  | Message                           | Ý nghĩa              |
| :---- | :-------------------------------- | :------------------- |
| `400` | `Limit must be a positive number` | `limit` không hợp lệ |
| `401` | Unauthorized                      | Chưa đăng nhập       |
| `403` | Forbidden                         | Không có quyền       |

### FE usage

- Dùng cho card hoặc panel “Low stock alerts”.
- Có thể group theo `status`.
- Nếu `products.length === 0`, hiển thị empty state “No low-stock items”.

---

## 3.4 `GET /dashboard/recent-orders`

### Mục đích

Lấy danh sách đơn hàng mới nhất.

### Query params

| Param   | Type     | Default | Mô tả               |
| :------ | :------- | :------ | :------------------ |
| `limit` | `number` | `10`    | Số đơn hàng cần lấy |

### Logic backend

- Sắp xếp `created_at desc`
- Lấy đúng `limit`
- Trả về các field đã được FE-friendly:
  - `id`: chính là `order_code`
  - `customer`: `receiver_name`
  - `email`: email của customer
  - `amount`: number
  - `status`
  - `date`: format `YYYY-MM-DD`

### Success response

```json
{
  "orders": [
    {
      "id": "ORD-20260414-001",
      "customer": "Nguyen Van A",
      "email": "a@example.com",
      "amount": 450000,
      "status": "DELIVERED",
      "date": "2026-04-14"
    }
  ]
}
```

### Error cases

| HTTP  | Message                           | Ý nghĩa              |
| :---- | :-------------------------------- | :------------------- |
| `400` | `Limit must be a positive number` | `limit` không hợp lệ |
| `401` | Unauthorized                      | Chưa đăng nhập       |
| `403` | Forbidden                         | Không có quyền       |

### FE usage

- Dùng cho bảng recent orders ở dashboard.
- Có thể map `status` sang badge màu ở FE.

---

## 3.5 `GET /dashboard/top-products`

### Mục đích

Lấy top sản phẩm theo doanh thu hoặc số lượng bán.

### Query params

| Param    | Type     | Default   | Allowed                |
| :------- | :------- | :-------- | :--------------------- |
| `sortBy` | `string` | `revenue` | `revenue`, `sales`     |
| `limit`  | `number` | `5`       | số dương, tối đa `100` |

### Logic backend

Backend:

1. group `order_item` theo `product_id`
2. bỏ các record không có `product_id`
3. chỉ tính các order không bị `CANCELLED`
4. aggregate:
   - `_sum.total_price`
   - `_sum.quantity`
5. sort theo:
   - `revenue` -> `_sum.total_price desc`
   - `sales` -> `_sum.quantity desc`
6. lấy product details để map thêm:
   - `productId`
   - `name`
   - `category`
   - `image`

Lưu ý:

- API này đang xếp hạng theo product gốc, không tách theo variant.
- Nếu product không map lại được từ `product_id`, backend sẽ bỏ record đó khỏi response cuối.

### Success response

```json
{
  "sortBy": "revenue",
  "products": [
    {
      "productId": "product-uuid",
      "name": "Tui Xach Da",
      "category": "Bags",
      "revenue": 2400000,
      "sales": 18,
      "image": "/uploads/products/bag-001.jpg"
    }
  ]
}
```

### Error cases

| HTTP  | Message                           | Ý nghĩa              |
| :---- | :-------------------------------- | :------------------- |
| `400` | `Limit must be a positive number` | `limit` không hợp lệ |
| `401` | Unauthorized                      | Chưa đăng nhập       |
| `403` | Forbidden                         | Không có quyền       |

### FE usage

- Dùng cho widget “Top products”.
- Có thể cho user đổi tab `Top by Revenue` / `Top by Sales` bằng cách đổi `sortBy`.

---

## 3.6 `GET /dashboard/activity-log`

### Mục đích

Lấy activity log gần đây của admin.

### Query params

| Param   | Type     | Default | Mô tả               |
| :------ | :------- | :------ | :------------------ |
| `limit` | `number` | `10`    | Số activity cần lấy |

### Logic backend

- sort `created_at desc`
- lấy đúng `limit`
- response đã map sẵn:
  - `admin`
  - `action`
  - `time`: chuỗi relative time, ví dụ `2 hours ago`
  - `type`
  - `createdAt`: ISO string gốc

### Success response

```json
{
  "activities": [
    {
      "admin": "Alex",
      "action": "Updated product price",
      "time": "2 hours ago",
      "type": "UPDATE",
      "createdAt": "2026-04-14T08:00:00.000Z"
    }
  ]
}
```

### Error cases

| HTTP  | Message                           | Ý nghĩa              |
| :---- | :-------------------------------- | :------------------- |
| `400` | `Limit must be a positive number` | `limit` không hợp lệ |
| `401` | Unauthorized                      | Chưa đăng nhập       |
| `403` | Forbidden                         | Không có quyền       |

### FE usage

- `time` dùng để hiển thị nhanh trong UI.
- `createdAt` dùng nếu FE muốn tooltip hoặc format lại theo locale riêng.

---

## 4. Luồng frontend đề xuất

## 4.1 Dashboard overview load

Khi user vào trang dashboard:

1. Gọi `GET /dashboard/stats?period=month`
2. Gọi `GET /dashboard/chart?from=...&to=...&precision=day`
3. Gọi `GET /dashboard/low-stock?limit=5`
4. Gọi `GET /dashboard/recent-orders?limit=10`
5. Gọi `GET /dashboard/top-products?sortBy=revenue&limit=5`
6. Gọi `GET /dashboard/activity-log?limit=10`

FE nên gọi song song các request này.

## 4.2 Khi user đổi bộ lọc kỳ của overview cards

1. Chỉ refetch `GET /dashboard/stats?period=...`
2. Không nhất thiết refetch toàn bộ dashboard nếu chart range không đổi

## 4.3 Khi user đổi range của chart

1. Tính `from`, `to`, `precision` ở FE
2. Gọi lại `GET /dashboard/chart?...`
3. Giữ nguyên các panel khác nếu không phụ thuộc range này

## 4.4 Khi user đổi tab top products

1. `Top Revenue` -> `GET /dashboard/top-products?sortBy=revenue&limit=5`
2. `Top Sales` -> `GET /dashboard/top-products?sortBy=sales&limit=5`

---

## 5. Mapping dữ liệu FE nên lưu ý

### Stats card

| Field        | Ý nghĩa          |
| :----------- | :--------------- |
| `title`      | Tên card         |
| `value`      | Giá trị hiện tại |
| `trend`      | `up` hoặc `down` |
| `trendValue` | % chênh lệch     |
| `trendLabel` | text so sánh     |

### Chart

| Field              | Ý nghĩa                            |
| :----------------- | :--------------------------------- |
| `data[].date`      | key trục X                         |
| `data[].revenue`   | doanh thu trong bucket             |
| `data[].orders`    | số đơn trong bucket                |
| `data[].customers` | số customer mới trong bucket       |
| `data[].products`  | số product active mới trong bucket |

### Low stock

| Field      | Ý nghĩa                            |
| :--------- | :--------------------------------- |
| `name`     | tên product hoặc product + variant |
| `sku`      | sku product/variant                |
| `stock`    | tồn hiện tại                       |
| `minStock` | ngưỡng cảnh báo                    |
| `status`   | `OUT_OF_STOCK` hoặc `CRITICAL`     |

---

## 6. Ghi chú triển khai

- Doc này bám theo code hiện tại trong:
  - `apps/api/src/module/dashboard/dashboard.controller.ts`
  - `apps/api/src/module/dashboard/dashboard.service.ts`
- Semantics hiện tại của metric là:
  - `New Customers`
  - `New Active Products`

không phải tổng active toàn hệ thống trong kỳ.

Nếu team muốn đổi business sau này, ví dụ:

- stats phải là tổng active hiện tại thay vì new trong kỳ
- chart phải chỉ tính order `PAID` hoặc `DELIVERED`
- low-stock phải lấy toàn bộ thay vì cắt theo `limit * 3`

thì doc này cần cập nhật lại tương ứng.
