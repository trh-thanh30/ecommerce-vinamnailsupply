# [Feature] FEAT-E04: Payment Processing (Stripe Integration) ⭐

## Goal

Tích hợp cổng thanh toán Stripe vào hệ thống để xử lý các giao dịch thẻ tín dụng và ghi nợ một cách an toàn (PCI DSS compliant). Bao gồm quy trình tạo Payment Intent, xác nhận thanh toán, xử lý Webhooks đồng bộ trạng thái, và quản lý hoàn tiền (Refund).

---

## Tại sao cần Feature này?

```
┌────────────────────────────────────────────────────────────────┐
│              VẤN ĐỀ KHÔNG CÓ FEATURE                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ❌ Problem 1: Không thể thanh toán online                      │
│     - Chỉ có COD (thanh toán khi nhận hàng).                    │
│     - Impact: Hạn chế tập khách hàng, rủi ro bom đơn cao.       │
│                                                                │
│  ❌ Problem 2: Rủi ro bảo mật dữ liệu thẻ                       │
│     - Nếu tự lưu thẻ trên server, hệ thống dễ bị tấn công.       │
│     - Impact: Vi phạm pháp luật, mất niềm tin khách hàng.       │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│               GIẢI PHÁP: FEATURE FEAT-E04                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ✅ Solution 1: Stripe Elements - Dữ liệu thẻ không qua server. │
│  ✅ Solution 2: Webhooks - Đồng bộ trạng thái đơn hàng tự động. │
│  ✅ Solution 3: Idempotency Keys - Chống trừ tiền trùng lặp.    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Scope

- **Bao gồm:**
  - Stripe Payment Intent API (backend).
  - Stripe React Elements integration (frontend).
  - Xử lý Stripe Webhooks (payment_intent.succeeded, failed).
  - Cơ chế Idempotency để tránh xử lý trùng.
  - Quản lý hoàn tiền (Refund) từ Admin Dashboard.
  - Support 3D Secure / SCA authentication.

- **Không bao gồm:**
  - Stripe Connect (cho Marketplace - Phase 2).
  - Apple Pay / Google Pay (Phase 2).

---

## Dependencies

- Depends on: FEAT-E03 (Order Creation).
- Blocks: FEAT-E05 (Order Mgmt Customer), FEAT-E11 (Admin Order).

---

## Data Model

### Payment & Refund Schema

```prisma
model Payment {
  id              String   @id @default(uuid())
  orderId         String   @unique
  order           Order    @relation(fields: [orderId], references: [id])

  method          PaymentMethod @default(STRIPE_CARD)
  status          PaymentStatus @default(PENDING)
  amount          Decimal  @db.Decimal(12, 2)
  currency        String   @default("VND")

  stripePaymentIntentId String? @unique
  transactionId   String?  @unique
  gatewayResponse Json?    // Toàn bộ response từ Stripe

  paidAt          DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  refunds         Refund[]
}

model Refund {
  id              String   @id @default(uuid())
  paymentId       String
  payment         Payment  @relation(fields: [paymentId], references: [id])

  amount          Decimal  @db.Decimal(12, 2)
  reason          String
  stripeRefundId  String?
  status          RefundStatus @default(PENDING)

  createdAt       DateTime @default(now())
  completedAt     DateTime?
}
```

---

## API Endpoints

### Payment Endpoints

| Method | Endpoint                                | Mô tả                       | Auth   |
| ------ | --------------------------------------- | --------------------------- | ------ |
| POST   | `/api/v1/payments/stripe/create-intent` | Tạo Payment Intent (Secret) | Bearer |
| POST   | `/api/v1/payments/stripe/confirm`       | Confirm status phía server  | Bearer |
| POST   | `/api/v1/webhooks/stripe`               | Handler cho Stripe Webhooks | Public |

---

## Business Logic & User Flow

### Stripe Payment Flow

```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant BE as API Service
    participant Stripe as Stripe Gateway

    User->>FE: Click "Thanh toán ngay"
    FE->>BE: POST /create-intent {orderId}
    BE->>Stripe: stripe.paymentIntents.create()
    Stripe-->>BE: Client Secret
    BE-->>FE: clientSecret & intentID

    FE->>User: Hiển thị form Stripe Card
    User->>FE: Nhập thông tin thẻ & Submit
    FE->>Stripe: stripe.confirmCardPayment()
    Stripe-->>FE: Result (Success/Fail)

    alt Success
        FE->>BE: POST /confirm {orderId}
        BE->>BE: Update Order = CONFIRMED
        BE-->>FE: OK
        FE->>User: Chuyển hướng trang Thành công
    end

    Note over BE,Stripe: Webhook Reliable Sync
    Stripe->>BE: Webhook (payment_intent.succeeded)
    BE->>BE: Update Payment & Order (Idempotent)
```

---

## Validation Rules

### Security Rules

- **Signature Verification:** Mọi request tới Webhook endpoint MUST xác thực signature bằng `STRIPE_WEBHOOK_SECRET`.
- **Amount Validation:** Không được tạo intent với số tiền khác tổng tiền đơn hàng.
- **Idempotency:** Sử dụng `orderId` hoặc `token` đặc thù để đảm bảo 1 đơn chỉ bị trừ tiền 1 lần.

---

## Acceptance Criteria

- [ ] AC1: Tạo được Client Secret của Stripe khi khách bấm thanh toán.
- [ ] AC2: Giao diện thẻ hiển thị đúng và validate đầu vào thẻ tốt.
- [ ] AC3: Xử lý thành công case 3D Secure (Yêu cầu xác thực OTP từ ngân hàng).
- [ ] AC4: Webhook ghi nhận đúng sự kiện và cập nhật trạng thái đơn hàng về CONFIRMED.
- [ ] AC5: Admin có thể thực hiện Refund trực tiếp từ hệ thống.
- [ ] AC6: Inventory Reserved được giải phóng (về Sold) sau khi có tín hiệu Webhook SUCCESS.

---

## Labels

`feature` `payment` `critical` `sprint-3` `backend` `frontend`

## Sprint

**Sprint 3** (Week 4)

## Estimated Effort

**60-80 hours**
