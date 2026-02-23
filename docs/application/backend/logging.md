# Logging & Monitoring

## Tổng quan

Backend dùng **Winston** cho structured logging với file rotation tự động. Log được ghi ra cả console (dev) và file (prod).

---

## Logger Module

```
common/logger/              ← Winston logger wrapper
├── logger.module.ts        ← Module definition
├── logger.service.ts       ← Winston service wrapper
└── logger.interface.ts     ← Logger interface
```

`LoggerModule` là global module với các feature logger được đăng ký tại `app.module.ts`:

```typescript
LoggerModule.forFeature(['HTTP', 'DATABASE', 'APP', 'EMAIL']);
```

### Inject Logger vào Service

```typescript
import { Injectable } from '@nestjs/common';
import { InjectLogger, LoggerService } from 'common/logger';

@Injectable()
export class OrderService {
  constructor(@InjectLogger('APP') private readonly logger: LoggerService) {}

  async createOrder(data: CreateOrderDto) {
    this.logger.info('Creating order', {
      customerId: data.customerId,
      itemCount: data.items.length,
    });

    try {
      const order = await this.prisma.order.create({ data });
      this.logger.info('Order created', { orderId: order.id });
      return order;
    } catch (error) {
      this.logger.error('Failed to create order', {
        error: error.message,
        stack: error.stack,
        data,
      });
      throw error;
    }
  }
}
```

---

## Log Levels

| Level   | Ý nghĩa                | Khi nào dùng                     |
| ------- | ---------------------- | -------------------------------- |
| `error` | Lỗi nghiêm trọng       | Exceptions, database failures    |
| `warn`  | Cảnh báo               | Deprecated usage, retry attempts |
| `info`  | Thông tin thông thường | Request handled, job completed   |
| `debug` | Chi tiết debug         | Variable values, execution flow  |

Cấu hình level qua `LOG_LEVEL` trong `.env` (default: `info`).

---

## Log Contexts (Feature Loggers)

| Context    | Mô tả                                         |
| ---------- | --------------------------------------------- |
| `HTTP`     | Request/response logs từ `HttpLogInterceptor` |
| `DATABASE` | Prisma queries & connection events            |
| `APP`      | Tổng quát — dùng trong các service            |
| `EMAIL`    | Email sending events                          |

---

## HTTP Request Logging

`HttpLogInterceptor` tự động log tất cả HTTP requests:

```
[HTTP] GET /api/v1/products 200 45ms - ::1
[HTTP] POST /api/v1/auth/login 401 12ms - 192.168.1.100
[HTTP] GET /api/v1/orders/123 200 234ms - ::1
```

Format log entry:

```json
{
  "timestamp": "2024-02-23T18:30:00.000Z",
  "level": "info",
  "context": "HTTP",
  "method": "GET",
  "url": "/api/v1/products",
  "statusCode": 200,
  "duration": "45ms",
  "ip": "127.0.0.1",
  "userAgent": "Mozilla/5.0..."
}
```

---

## File Output

Log files được lưu tại `apps/api/logs/`:

```
logs/
├── app-2024-02-23.log      ← Tất cả logs
├── error-2024-02-23.log    ← Chỉ error logs
└── ...
```

Cấu hình rotation:

| Biến                 | Default | Mô tả                      |
| -------------------- | ------- | -------------------------- |
| `LOG_FILE_MAX_SIZE`  | `10m`   | Kích thước tối đa mỗi file |
| `LOG_FILE_MAX_FILES` | `5`     | Số file giữ lại            |

Sau khi đạt kích thước tối đa, file cũ được nén và file mới được tạo tự động (`winston-daily-rotate-file`).

---

## Console Logging (Development)

Trong `development`, log được in ra console với format màu sắc:

```
[2024-02-23 18:30:00] INFO  [APP] Server started on port 3000
[2024-02-23 18:30:01] INFO  [HTTP] GET /api/v1/health 200 5ms
[2024-02-23 18:30:15] ERROR [APP] Database connection failed
  Error: connection refused
    at PrismaService.connect (prisma.service.ts:24)
```

`signale` được dùng cho startup logs với icon trực quan (🚀, 📋, ⚡...).

---

## Exception Logging

`AllExceptionsFilter` tự động bắt và log tất cả uncaught exceptions:

```typescript
// Prisma exception
{
  "level": "error",
  "context": "APP",
  "message": "Database operation failed",
  "error": {
    "code": "P2002",
    "field": "email",
    "model": "User"
  }
}

// HTTP exception (4xx) — chỉ warn, không error
{
  "level": "warn",
  "context": "HTTP",
  "message": "Request validation failed",
  "statusCode": 400,
  "path": "/api/v1/users"
}

// Server error (5xx) — log as error
{
  "level": "error",
  "context": "HTTP",
  "message": "Internal server error",
  "statusCode": 500,
  "stack": "..."
}
```

---

## Health Check

Endpoint health check (không yêu cầu auth, không có global prefix `/api/v1`):

```
GET /health
GET /health/liveness
GET /health/readiness
```

```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "redis": { "status": "up" },
    "memory": { "status": "up" }
  },
  "error": {},
  "details": {
    "database": { "status": "up" },
    "redis": { "status": "up" },
    "memory": {
      "status": "up",
      "heapUsed": 52428800,
      "heapTotal": 104857600
    }
  }
}
```

Sử dụng `@nestjs/terminus` để kiểm tra:

- Database connectivity (qua Prisma)
- Redis connectivity
- Memory heap usage
- Disk usage (tuỳ chọn)

Bật/tắt qua `HEALTH_ENDPOINTS_ENABLED=true` trong `.env`.

---

## Monitoring (Tùy chọn)

Khi `PROMETHEUS_ENABLED=true`, metrics được expose tại:

```
GET http://localhost:{METRICS_PORT}/metrics
```

Metrics bao gồm:

- HTTP request count & duration
- Active database connections
- Job queue size
- Memory & CPU usage
