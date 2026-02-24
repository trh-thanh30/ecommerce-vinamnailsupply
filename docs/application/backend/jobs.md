# Background Jobs & Scheduled Tasks

## Tổng quan

Backend sử dụng hai cơ chế xử lý nền:

| Cơ chế        | Thư viện         | Mục đích                                      |
| ------------- | ---------------- | --------------------------------------------- |
| **Job Queue** | BullMQ + Redis   | Xử lý tác vụ nặng bất đồng bộ (email, export) |
| **Cron Jobs** | @nestjs/schedule | Tác vụ định kỳ theo thời gian                 |

---

## BullMQ Job Queue

### Kiến trúc

```
API Server                    Redis                  Worker Process
    │                           │                         │
    │  jobQueue.add('send-email', data)                   │
    │ ─────────────────────── ▶ │                         │
    │                           │                         │
    │                           │ ← Worker polling        │
    │                           │ ─────────────────────▶  │
    │                           │                         │ process job
    │                           │ ◀─────────────────────  │
    │                           │   job completed         │
```

### Module Jobs

```
module/jobs/
├── jobs.module.ts
└── jobs.service.ts     ← Thêm jobs vào queue
```

### Định nghĩa Queue

```typescript
// Tạo queue trong module
@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email', // ← tên queue
    }),
    BullModule.registerQueue({
      name: 'export',
    }),
  ],
  providers: [JobsService],
})
export class JobsModule {}
```

### Thêm Job vào Queue

```typescript
// jobs.service.ts
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class JobsService {
  constructor(
    @InjectQueue('email') private emailQueue: Queue,
    @InjectQueue('export') private exportQueue: Queue,
  ) {}

  // Gửi email bất đồng bộ
  async queueWelcomeEmail(userId: string, email: string) {
    await this.emailQueue.add(
      'welcome-email',
      {
        userId,
        email,
        template: 'welcome',
      },
      {
        delay: 0,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    );
  }

  // Queue export báo cáo
  async queueExport(tenantId: string, type: string, filters: object) {
    const job = await this.exportQueue.add('generate-report', {
      tenantId,
      type,
      filters,
      requestedAt: new Date().toISOString(),
    });

    return { jobId: job.id };
  }
}
```

### Email Worker Processor

```
workers/email/
├── worker.main.ts        ← Entry point (process riêng biệt)
├── email.processor.ts    ← Xử lý job
└── ...
```

```typescript
// workers/email/email.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  async process(job: Job) {
    switch (job.name) {
      case 'welcome-email':
        await this.sendWelcomeEmail(job.data);
        break;
      case 'verification-email':
        await this.sendVerificationEmail(job.data);
        break;
      case 'password-reset':
        await this.sendPasswordResetEmail(job.data);
        break;
      default:
        throw new Error(`Unknown job type: ${job.name}`);
    }
  }

  private async sendWelcomeEmail(data: { email: string; userId: string }) {
    // Gọi Nodemailer để gửi email
  }
}
```

### Chạy Worker

```bash
# Khởi động hạ tầng (Redis + Database) - Chạy ở root
pnpm infra:up

# Development (hot reload) - Chạy ở root
pnpm dev:worker

# Production - Chạy ở root (yêu cầu build trước)
pnpm build:be
pnpm start:worker
```

### Default Job Options

Cấu hình mặc định cho tất cả jobs trong `bull.config.ts`:

| Option                 | Value         | Ý nghĩa                             |
| ---------------------- | ------------- | ----------------------------------- |
| `attempts`             | 3             | Thử lại tối đa 3 lần nếu thất bại   |
| `backoff.type`         | `exponential` | Tăng thời gian chờ theo cấp số nhân |
| `backoff.delay`        | 5000ms        | Delay ban đầu                       |
| `removeOnComplete.age` | 3600s         | Xoá job thành công sau 1 giờ        |
| `removeOnFail.age`     | 86400s        | Giữ job thất bại 24 giờ để debug    |

---

## Scheduled Jobs (Cron)

Backend dùng `@nestjs/schedule` để định nghĩa cron jobs trực tiếp bằng decorator:

```typescript
// module/jobs/cron.service.ts
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class CronService {
  // Chạy mỗi ngày lúc 2:00 AM (dùng TZ từ .env)
  @Cron(process.env.EXAMPLE_CRON || '0 2 * * *')
  async dailyCleanup() {
    console.log('Dọn dẹp dữ liệu hết hạn...');
    // Xoá sessions hết hạn, cache cũ...
  }

  // Dùng constant có sẵn
  @Cron(CronExpression.EVERY_HOUR)
  async refreshStatistics() {
    console.log('Cập nhật thống kê...');
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async generateDailyReport() {
    console.log('Tạo báo cáo hàng ngày...');
  }

  @Cron(CronExpression.EVERY_WEEK)
  async weeklyBackup() {
    console.log('Backup dữ liệu tuần...');
  }
}
```

### Timezone

Timezone được cấu hình qua biến `TZ` trong `.env`:

```dotenv
TZ=Asia/Ho_Chi_Minh   # UTC+7
```

### Cron Expression Reference

```
┌──── giây (0-59) — tùy chọn
│ ┌──── phút (0-59)
│ │ ┌──── giờ (0-23)
│ │ │ ┌──── ngày trong tháng (1-31)
│ │ │ │ ┌──── tháng (1-12)
│ │ │ │ │ ┌──── ngày trong tuần (0-7, 0 và 7 = CN)
│ │ │ │ │ │
* * * * * *
```

| Expression     | Ý nghĩa                   |
| -------------- | ------------------------- |
| `0 2 * * *`    | 2:00 AM mỗi ngày          |
| `0 * * * *`    | Đầu mỗi giờ               |
| `0 6 * * 1`    | 6:00 AM thứ Hai hàng tuần |
| `*/30 * * * *` | Mỗi 30 phút               |
| `0 0 1 * *`    | 00:00 ngày đầu tháng      |

---

## Job Types được định nghĩa sẵn

### Email Jobs (`queue: 'email'`)

| Job name             | Dữ liệu                         | Mô tả                       |
| -------------------- | ------------------------------- | --------------------------- |
| `welcome-email`      | `{ userId, email }`             | Email chào mừng khi đăng ký |
| `verification-email` | `{ userId, email, token }`      | Email xác thực tài khoản    |
| `password-reset`     | `{ userId, email, resetToken }` | Email đặt lại mật khẩu      |

### Export Jobs (`queue: 'export'`) — _Coming soon_

| Job name          | Dữ liệu                         | Mô tả                   |
| ----------------- | ------------------------------- | ----------------------- |
| `export-orders`   | `{ tenantId, filters, format }` | Xuất danh sách đơn hàng |
| `export-products` | `{ tenantId, filters, format }` | Xuất danh sách sản phẩm |
| `generate-report` | `{ tenantId, type, period }`    | Tạo báo cáo tổng hợp    |

---

## Monitoring Jobs

Kiểm tra trạng thái queue qua API (nếu endpoint được bật):

```bash
# Xem jobs đang chờ
GET /api/v1/admin/jobs/email/waiting

# Xem jobs thất bại
GET /api/v1/admin/jobs/email/failed

# Retry job thất bại
POST /api/v1/admin/jobs/email/{jobId}/retry
```

Hoặc dùng [Bull Board](https://github.com/felixmosh/bull-board) để có UI trực quan.
