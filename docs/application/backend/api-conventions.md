# API Conventions

## Base URL

```
http://localhost:{PORT}/api/v1/
```

Tất cả API endpoints đều có prefix `/api/v1/`, **ngoại trừ** health check (`/health`).

---

## Response Format chuẩn

Tất cả response được wrap bởi `ResponseInterceptor` theo format sau:

### ✅ Thành công (2xx)

#### Trả về object đơn lẻ

```json
{
  "data": {
    "id": "abc123",
    "email": "user@example.com",
    "name": "Nguyen Van A"
  },
  "statusCode": 200,
  "message": "Success",
  "timestamp": "2024-02-23T18:30:00.000Z"
}
```

#### Trả về danh sách có phân trang

```json
{
  "data": [
    { "id": "1", "name": "Product A" },
    { "id": "2", "name": "Product B" }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  },
  "statusCode": 200,
  "message": "Success",
  "timestamp": "2024-02-23T18:30:00.000Z"
}
```

### ❌ Lỗi (4xx / 5xx)

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "email must be a valid email address"
    },
    {
      "field": "password",
      "message": "password must be at least 8 characters"
    }
  ],
  "error": "Bad Request",
  "timestamp": "2024-02-23T18:30:00.000Z",
  "path": "/api/v1/auth/register"
}
```

---

## HTTP Status Codes

| Code  | Ý nghĩa               | Tình huống sử dụng                         |
| ----- | --------------------- | ------------------------------------------ |
| `200` | OK                    | GET, PUT thành công                        |
| `201` | Created               | POST tạo tài nguyên thành công             |
| `204` | No Content            | DELETE thành công                          |
| `400` | Bad Request           | Validation lỗi, dữ liệu không hợp lệ       |
| `401` | Unauthorized          | Chưa đăng nhập hoặc token hết hạn          |
| `403` | Forbidden             | Không có quyền truy cập                    |
| `404` | Not Found             | Tài nguyên không tồn tại                   |
| `409` | Conflict              | Dữ liệu trùng lặp (e.g., email đã tồn tại) |
| `422` | Unprocessable Entity  | Dữ liệu hợp lệ nhưng không xử lý được      |
| `429` | Too Many Requests     | Vượt rate limit                            |
| `500` | Internal Server Error | Lỗi server không mong đợi                  |

---

## Validation

Backend dùng **class-validator + class-transformer** để validate request body qua DTOs:

```typescript
// register.dto.ts
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;
}
```

**ValidationPipe** được cấu hình global với:

```typescript
new ValidationPipe({
  whitelist: true, // ← Loại bỏ fields không khai báo trong DTO
  transform: true, // ← Tự động transform types
  forbidNonWhitelisted: true, // ← Throw error nếu có field lạ
  transformOptions: {
    enableImplicitConversion: true, // ← Convert string "123" → number 123
  },
});
```

---

## Phân trang (Pagination)

### Query Parameters chuẩn

```
GET /api/v1/products?page=1&limit=20&sortBy=createdAt&order=desc
```

| Param    | Type        | Default     | Mô tả                         |
| -------- | ----------- | ----------- | ----------------------------- |
| `page`   | number      | 1           | Trang hiện tại                |
| `limit`  | number      | 20          | Số items mỗi trang (max: 100) |
| `sortBy` | string      | `createdAt` | Field để sắp xếp              |
| `order`  | `asc\|desc` | `desc`      | Chiều sắp xếp                 |
| `search` | string      | —           | Từ khoá tìm kiếm              |

### DTO Phân trang

```typescript
// common/dto/pagination.dto.ts
import { IsOptional, IsInt, Min, Max, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  sortBy?: string = 'createdAt';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';
}
```

---

## Authentication Header

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Naming Conventions cho API

### URL

- Dùng **kebab-case** cho URL segments: `/api/v1/product-categories`
- Dùng danh từ số nhiều: `/api/v1/orders` không phải `/api/v1/order`
- Resource ID trong path: `/api/v1/orders/:id`
- Nested resource: `/api/v1/orders/:id/items`

### Query Parameters

- Dùng **camelCase**: `?sortBy=createdAt&pageSize=10`

### Request/Response Body

- Dùng **camelCase**: `{ "firstName": "Nguyen", "createdAt": "..." }`

---

## Error Codes thường gặp

| Error Code              | HTTP | Mô tả                   |
| ----------------------- | ---- | ----------------------- |
| `INVALID_CREDENTIALS`   | 401  | Email hoặc password sai |
| `TOKEN_EXPIRED`         | 401  | Access token hết hạn    |
| `TOKEN_INVALID`         | 401  | Token không hợp lệ      |
| `REFRESH_TOKEN_EXPIRED` | 401  | Refresh token hết hạn   |
| `FORBIDDEN`             | 403  | Không có quyền          |
| `USER_NOT_FOUND`        | 404  | User không tồn tại      |
| `EMAIL_ALREADY_EXISTS`  | 409  | Email đã được đăng ký   |
| `VALIDATION_FAILED`     | 400  | Dữ liệu không hợp lệ    |
| `RATE_LIMIT_EXCEEDED`   | 429  | Gửi quá nhiều request   |

---

## Rate Limiting Headers

Khi bị rate limit, response có headers:

```http
HTTP/1.1 429 Too Many Requests
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1700000060
Retry-After: 45
```

---

## CORS

Origins được phép cấu hình qua `CORS_ORIGINS` (phân cách bằng dấu phẩy):

```dotenv
CORS_ORIGINS=http://localhost:3000,http://localhost:4200,https://pos.example.com
```

Credentials (cookies) được hỗ trợ: `Access-Control-Allow-Credentials: true`.

---

## Content Type

```http
Content-Type: application/json
Accept: application/json
```

Upload file: `multipart/form-data`.

---

## Versioning

API hiện tại: **v1** (`/api/v1/`)

Khi có breaking changes, phiên bản mới sẽ được tạo song song (`/api/v2/`) và phiên bản cũ sẽ có thông báo deprecation trước khi ngừng hỗ trợ.
