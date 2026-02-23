# Database & ORM

## Tổng quan

Backend sử dụng **Prisma** làm ORM chính với **PostgreSQL** là database relational. **Redis** đảm nhận vai trò cache và message broker cho BullMQ job queue.

---

## PostgreSQL + Prisma

### Kết nối

Cấu hình kết nối PostgreSQL qua Prisma:

```prisma
// apps/api/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Connection string được tự động tạo từ các biến `DB_*` trong `.env`:

```
postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?schema={DB_SCHEMA}
```

### PrismaService

`PrismaService` là wrapper quanh `PrismaClient` — inject vào bất kỳ service nào cần truy cập database:

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'database/prisma/prisma.service';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserDto) {
    return this.prisma.user.create({ data });
  }
}
```

`PrismaModule` là **global module** — không cần import vào từng module riêng lẻ.

---

## Prisma CLI Commands

| Script                            | Mô tả                                          |
| --------------------------------- | ---------------------------------------------- |
| `pnpm prisma:migrate`             | Tạo & chạy migration mới (dev)                 |
| `pnpm prisma:migrate:reset:dev`   | Reset database & chạy lại tất cả migrations    |
| `pnpm prisma:migrate:reset:force` | Reset không confirm                            |
| `pnpm prisma:generate`            | Regenerate Prisma Client từ schema             |
| `pnpm prisma:studio`              | Mở Prisma Studio (GUI)                         |
| `pnpm db:push:dev`                | Push schema thẳng lên DB (không tạo migration) |
| `pnpm db:push:test`               | Push schema lên DB test                        |
| `pnpm db:push:prod`               | Push schema lên DB production                  |
| `pnpm db:seed:dev`                | Chạy seed data (dev)                           |
| `pnpm db:seed:test`               | Chạy seed data (test)                          |
| `pnpm db:seed:prod`               | Chạy seed data (prod)                          |

### Tạo migration mới

```bash
cd apps/api

# Tạo migration (thêm tên mô tả rõ ràng)
pnpm prisma:migrate
# Prisma sẽ hỏi: "Enter a name for the new migration:" → add_products_table
```

### Workflow chuẩn khi thay đổi schema

```bash
# 1. Sửa prisma/schema.prisma
# 2. Tạo migration
pnpm prisma:migrate

# 3. Regenerate client (tự động sau migrate, nhưng nếu cần thủ công)
pnpm prisma:generate

# 4. Kiểm tra dữ liệu
pnpm prisma:studio
```

---

## Prisma Transactions

Dùng transactions khi cần thực hiện nhiều thao tác database phải thành công hoặc rollback cùng nhau:

```typescript
// Interactive transaction (khuyến nghị)
const result = await this.prisma.$transaction(async (tx) => {
  const order = await tx.order.create({ data: orderData });

  await tx.inventory.update({
    where: { productId: orderData.productId },
    data: { stock: { decrement: orderData.quantity } },
  });

  await tx.payment.create({
    data: { orderId: order.id, amount: orderData.total },
  });

  return order;
});

// Sequential transaction (đơn giản)
const [users, orders] = await this.prisma.$transaction([
  this.prisma.user.findMany(),
  this.prisma.order.findMany(),
]);
```

---

## Soft Delete Pattern

Các entity quan trọng nên dùng soft delete thay vì xoá thật:

```prisma
model Product {
  id        String    @id @default(cuid())
  name      String
  deletedAt DateTime? // ← null = active, có giá trị = đã xoá

  @@map("products")
}
```

```typescript
// Soft delete
await this.prisma.product.update({
  where: { id },
  data: { deletedAt: new Date() },
});

// Query chỉ lấy active records
await this.prisma.product.findMany({
  where: { deletedAt: null },
});
```

---

## Redis

### Kết nối

Cấu hình trong `.env`:

```dotenv
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=           # để trống nếu không có password
```

`RedisModule` là **global module** — inject `RedisService` vào bất kỳ service nào.

### Cách dùng RedisService

```typescript
import { Injectable } from '@nestjs/common';
import { RedisService } from 'database/redis/redis.service';

@Injectable()
export class CacheService {
  constructor(private readonly redis: RedisService) {}

  // Set với TTL (giây)
  async set(key: string, value: unknown, ttl = 300) {
    await this.redis.set(key, JSON.stringify(value), 'EX', ttl);
  }

  // Get
  async get<T>(key: string): Promise<T | null> {
    const raw = await this.redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  // Delete
  async del(key: string) {
    await this.redis.del(key);
  }
}
```

### Key naming convention

```
{domain}:{entity}:{id}:{field}

# Ví dụ:
user:profile:abc123
tenant:settings:xyz789
auth:refresh-token:user-id-abc
rate-limit:ip:192.168.1.1
```

### BullMQ — Redis như Queue Broker

BullMQ dùng Redis để lưu trữ job queue. Cấu hình trong `bull.config.ts`:

```typescript
export const bullConfig = (config: ConfigService): BullRootModuleOptions => ({
  connection: {
    host: config.get<string>('REDIS_HOST', 'localhost'),
    port: config.get<number>('REDIS_PORT', 6379),
    password: config.get<string>('REDIS_PASSWORD', ''),
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 3600 }, // Xoá jobs thành công sau 1h
    removeOnFail: { age: 86400 }, // Xoá jobs thất bại sau 24h
  },
  prefix: 'bullmq',
});
```

---

## Connection Pooling

Prisma tự động quản lý connection pool. Điều chỉnh trong Database URL nếu cần:

```dotenv
DATABASE_URL="postgresql://user:pass@host:5432/db?schema=public&connection_limit=10&pool_timeout=20"
```

Hoặc qua `@prisma/adapter-pg` để có thêm kiểm soát:

```typescript
// database/prisma/prisma.service.ts
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
```

---

## Seeding

File seed: `apps/api/prisma/seed.ts`

```bash
# Seed dữ liệu mẫu
pnpm db:seed:dev

# Hoặc trực tiếp
dotenv -e ../../.env.development -- ts-node prisma/seed.ts
```

Seed nên bao gồm:

- Tài khoản admin mặc định
- Categories / Product types mẫu
- Roles & permissions
