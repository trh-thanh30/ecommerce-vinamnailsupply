# Feature Breakdown & Dependencies

## E-Commerce Platform - Complete System Specification

**Version:** 1.0
**Ngày:** 08/03/2026
**Status:** Ready for Development
**Scope:** E-Commerce Platform (Frontend + Admin Dashboard) với Stripe Payment Integration

---

## 1. Tổng quan Hệ thống

### 1.1 Mô tả Dự án

Xây dựng nền tảng thương mại điện tử (TMĐT) hoàn chỉnh bao gồm:

- **Frontend (Trang bán hàng):** Hiển thị sản phẩm, giỏ hàng, checkout, thanh toán Stripe
- **Admin Dashboard:** Quản lý sản phẩm, đơn hàng, khách hàng, thanh toán
- **Payment Gateway:** Stripe integration với webhook handlers

### 1.2 Kiến trúc Tổng thể

```
┌─────────────────────────────────────────────────────────┐
│          PostgreSQL Database (Single Source)             │
│    (Shared for ecommerce & admin, with backups)         │
└─────────────────────────────────────────────────────────┘
                          ↓
        ┌─────────────────┬────────────────┐
        ↓                 ↓                ↓
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  NestJS      │  │   Stripe     │  │  External    │
│  Backend API │  │   Payment    │  │  Services    │
│  (REST)      │  │   Gateway    │  │  (Email,etc) │
└──────────────┘  └──────────────┘  └──────────────┘
        ↓                 ↓
    ┌───────────────────────────┐
    ↓                           ↓
┌──────────────────┐   ┌─────────────────┐
│  React Frontend  │   │  Admin React    │
│  (Ecommerce)     │   │  Dashboard      │
│                  │   │                 │
│ - Product List   │   │ - Product CRUD  │
│ - Cart           │   │ - Orders        │
│ - Checkout       │   │ - Customers     │
│ - Payment(Stripe)│   │ - Analytics     │
│ - Orders        │   │ - Settings      │
│ - Account       │   │ - Payments      │
└──────────────────┘   └─────────────────┘
```

### 1.3 Giá trị Cốt lõi

- **Đơn giản & Hiệu quả:** Một hệ thống TMĐT đầy đủ
- **Secure Payment:** Stripe integration với PCI DSS compliance
- **Scalable:** Hỗ trợ 1000+ concurrent users
- **Admin-friendly:** Dashboard toàn bộ chức năng quản lý

---

## 2. Feature Breakdown

### 2.1 FEAT-E01: Product Catalog System

#### 2.1.1 Mô tả

Hiển thị sản phẩm với bộ lọc, tìm kiếm, danh mục, thương hiệu, biến thể (variant), quản lý tồn kho.

#### 2.1.2 API Endpoints

| Method | Endpoint                                   | Description                                 | Auth   |
| ------ | ------------------------------------------ | ------------------------------------------- | ------ |
| GET    | `/api/v1/products`                         | Danh sách sản phẩm (filter, sort, paginate) | Public |
| GET    | `/api/v1/products/:id`                     | Chi tiết sản phẩm                           | Public |
| GET    | `/api/v1/products/:id/variants`            | Danh sách biến thể                          | Public |
| GET    | `/api/v1/products/search`                  | Tìm kiếm sản phẩm                           | Public |
| GET    | `/api/v1/categories`                       | Danh sách danh mục (tree)                   | Public |
| GET    | `/api/v1/brands`                           | Danh sách thương hiệu                       | Public |
| POST   | `/api/v1/admin/products`                   | Tạo sản phẩm mới                            | Admin  |
| PUT    | `/api/v1/admin/products/:id`               | Cập nhật sản phẩm                           | Admin  |
| DELETE | `/api/v1/admin/products/:id`               | Xoá sản phẩm (soft delete)                  | Admin  |
| POST   | `/api/v1/admin/products/:id/variants`      | Tạo variant                                 | Admin  |
| PUT    | `/api/v1/admin/products/:id/variants/:vid` | Cập nhật variant                            | Admin  |
| POST   | `/api/v1/admin/inventory`                  | Cập nhật tồn kho                            | Admin  |
| GET    | `/api/v1/admin/inventory/logs`             | Lịch sử thay đổi tồn kho                    | Admin  |

#### 2.1.3 Data Models

```typescript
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

  tags            Tag[]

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
  orderItems      OrderItem[]

  isActive        Boolean  @default(true)
}

model Inventory {
  id              String   @id @default(uuid())
  productId       String?  @unique
  product         Product? @relation(fields: [productId], references: [id])

  variantId       String?  @unique
  variant         ProductVariant? @relation(fields: [variantId], references: [id])

  quantity        Int      @default(0)
  reserved        Int      @default(0) // For pending orders
  minQuantity     Int      @default(5)

  logs            InventoryLog[]
  updatedAt       DateTime @updatedAt
}

model InventoryLog {
  id              String           @id @default(uuid())
  inventoryId     String
  inventory       Inventory        @relation(fields: [inventoryId], references: [id])

  action          InventoryAction
  quantity        Int
  beforeQty       Int
  afterQty        Int
  note            String?
  refId           String?

  createdAt       DateTime @default(now())
}

enum InventoryAction {
  IMPORT
  EXPORT
  ADJUST
  RETURN
  DAMAGE
}

enum ProductStatus {
  ACTIVE
  INACTIVE
  DRAFT
  ARCHIVED
}
```

#### 2.1.4 Business Rules

- Sản phẩm phải có: name, category, basePrice, thumbnail
- SKU phải unique
- Sale price ≤ base price
- Variant kế thừa giá từ product nhưng có thể override
- Chỉ ACTIVE sản phẩm mới hiển thị cho khách
- Inventory: track quantity, reserved (pending orders), minQuantity (alert)

#### 2.1.5 Acceptance Criteria

- [ ] Product listing với pagination (12/20 per page)
- [ ] Filter by category, brand, price range
- [ ] Full-text search
- [ ] Product detail với image gallery & variant selection
- [ ] Variant pricing & stock visibility
- [ ] Soft delete giữ purchase history

---

### 2.2 FEAT-E02: Shopping Cart Management

#### 2.2.1 Mô tả

Quản lý giỏ hàng: add/remove/update, coupon application, shipping calculation.

#### 2.2.2 API Endpoints

| Method | Endpoint                          | Description       | Auth   |
| ------ | --------------------------------- | ----------------- | ------ |
| POST   | `/api/v1/cart/items`              | Thêm vào giỏ      | Bearer |
| GET    | `/api/v1/cart`                    | Xem giỏ hàng      | Bearer |
| PUT    | `/api/v1/cart/items/:id`          | Cập nhật số lượng | Bearer |
| DELETE | `/api/v1/cart/items/:id`          | Xoá từ giỏ        | Bearer |
| DELETE | `/api/v1/cart`                    | Xoá toàn bộ giỏ   | Bearer |
| POST   | `/api/v1/cart/coupon`             | Áp dụng coupon    | Bearer |
| DELETE | `/api/v1/cart/coupon`             | Xoá coupon        | Bearer |
| POST   | `/api/v1/cart/calculate-shipping` | Tính phí ship     | Bearer |

#### 2.2.3 Data Models

```typescript
model Cart {
  id              String   @id @default(uuid())
  userId          String   @unique
  user            User     @relation(fields: [userId], references: [id])

  items           CartItem[]
  couponId        String?
  coupon          Coupon?  @relation(fields: [couponId], references: [id])

  subtotal        Decimal  @db.Decimal(12, 2) @default(0)
  discountAmount  Decimal  @db.Decimal(12, 2) @default(0)
  shippingFee     Decimal  @db.Decimal(12, 2) @default(0)
  total           Decimal  @db.Decimal(12, 2) @default(0)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model CartItem {
  id              String   @id @default(uuid())
  cartId          String
  cart            Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)

  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  variantId       String?
  variant         ProductVariant? @relation(fields: [variantId], references: [id])

  quantity        Int
  unitPrice       Decimal  @db.Decimal(12, 2)
  totalPrice      Decimal  @db.Decimal(12, 2)

  addedAt         DateTime @default(now())
}
```

#### 2.2.4 Cart Flow

```
Add Product → Validate Stock → Check Inventory.reserved
             ↓ (if in cart, increase qty)

Update Qty → Validate new qty <= available
            ↓ (available = quantity - reserved)

Apply Coupon → Validate: min_order, usage, date range
              ↓ Calculate discount

Calculate Shipping → Based on address + weight
                    ↓ Update total
```

#### 2.2.5 Acceptance Criteria

- [ ] Add product to cart (login required)
- [ ] Update quantity với stock validation
- [ ] Remove items hoặc clear cart
- [ ] Coupon validation & application
- [ ] Shipping fee calculation
- [ ] Cart persistence (localStorage + DB sync)
- [ ] Real-time inventory check

---

### 2.3 FEAT-E03: Checkout & Order Creation

#### 2.3.1 Mô tả

Checkout flow hoàn chỉnh: chọn địa chỉ, phương thức thanh toán, tạo order, lock inventory.

#### 2.3.2 API Endpoints

| Method | Endpoint                    | Description                | Auth   |
| ------ | --------------------------- | -------------------------- | ------ |
| GET    | `/api/v1/addresses`         | Danh sách địa chỉ của user | Bearer |
| POST   | `/api/v1/addresses`         | Tạo địa chỉ mới            | Bearer |
| PUT    | `/api/v1/addresses/:id`     | Cập nhật địa chỉ           | Bearer |
| DELETE | `/api/v1/addresses/:id`     | Xoá địa chỉ                | Bearer |
| POST   | `/api/v1/checkout/validate` | Validate cart & inventory  | Bearer |
| POST   | `/api/v1/orders`            | Tạo order (lock inventory) | Bearer |
| GET    | `/api/v1/orders`            | Danh sách đơn hàng         | Bearer |
| GET    | `/api/v1/orders/:id`        | Chi tiết đơn hàng          | Bearer |
| PUT    | `/api/v1/orders/:id/cancel` | Hủy đơn (PENDING only)     | Bearer |

#### 2.3.3 Data Models

```typescript
model Order {
  id              String   @id @default(uuid())
  orderCode       String   @unique // ORD-20240308-001
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  // Snapshot of checkout info
  receiverName    String
  receiverPhone   String
  addressId       String
  address         Address  @relation(fields: [addressId], references: [id])

  items           OrderItem[]

  subtotal        Decimal  @db.Decimal(12, 2)
  discountAmount  Decimal  @db.Decimal(12, 2) @default(0)
  shippingFee     Decimal  @db.Decimal(12, 2)
  totalAmount     Decimal  @db.Decimal(12, 2)

  couponId        String?
  coupon          Coupon?  @relation(fields: [couponId], references: [id])

  status          OrderStatus @default(PENDING)
  payment         Payment?

  note            String?
  cancelReason    String?

  confirmedAt     DateTime?
  shippedAt       DateTime?
  deliveredAt     DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model OrderItem {
  id              String   @id @default(uuid())
  orderId         String
  order           Order    @relation(fields: [orderId], references: [id])

  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  variantId       String?
  variant         ProductVariant? @relation(fields: [variantId], references: [id])

  // Snapshot
  name            String
  sku             String?
  attributes      Json?
  image           String?

  unitPrice       Decimal  @db.Decimal(12, 2)
  quantity        Int
  totalPrice      Decimal  @db.Decimal(12, 2)

  review          Review?
}

model Address {
  id              String   @id @default(uuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  receiverName    String
  phone           String

  province        String
  district        String
  ward            String
  street          String
  note            String?

  isDefault       Boolean  @default(false)

  orders          Order[]
}

enum OrderStatus {
  PENDING       // Awaiting payment
  CONFIRMED     // Payment received
  PROCESSING    // Preparing to ship
  SHIPPING      // In transit
  DELIVERED     // Completed
  CANCELLED     // Cancelled by customer
  REFUNDED      // Money refunded
}
```

#### 2.3.4 Checkout Flow

```
1. Validate Cart
   └─ Check all items in stock

2. Select Address
   └─ Choose từ saved hoặc create new

3. Calculate Shipping
   └─ Based on address & weight

4. Apply Coupon (if any)
   └─ Validate coupon rules

5. Create Order
   ├─ Lock inventory (reserved = +qty)
   ├─ Create Order + OrderItems
   ├─ Create Payment record
   └─ Return order + payment info

6. Payment (Stripe)
   └─ Thực hiện thanh toán

7. After Payment
   ├─ If PAID: order.status = CONFIRMED, reserved → sold
   └─ If FAILED: release reserved inventory
```

#### 2.3.5 Acceptance Criteria

- [ ] Address CRUD (create, read, update, delete)
- [ ] Shipping fee calculation
- [ ] Order creation với inventory locking
- [ ] Order code generation (unique, formatted)
- [ ] Coupon validation
- [ ] Cart → Order atomic transaction
- [ ] Email confirmation after order

---

### 2.4 FEAT-E04: Payment Processing (Stripe Integration) ⭐

#### 2.4.1 Mô tả

**Complete Stripe payment integration** cho card payments, webhooks, refunds.

#### 2.4.2 API Endpoints

| Method | Endpoint                                | Description                     | Auth                        |
| ------ | --------------------------------------- | ------------------------------- | --------------------------- |
| POST   | `/api/v1/payments/stripe/create-intent` | Tạo Stripe Payment Intent       | Bearer                      |
| POST   | `/api/v1/payments/stripe/confirm`       | Confirm payment (Client Secret) | Bearer                      |
| GET    | `/api/v1/payments/:orderId/status`      | Lấy payment status              | Bearer                      |
| POST   | `/api/v1/payments/:paymentId/refund`    | Request refund                  | Bearer/Admin                |
| POST   | `/api/v1/webhooks/stripe`               | Stripe webhook handler          | Public (Signature verified) |
| GET    | `/api/v1/admin/payments`                | Danh sách tất cả payments       | Admin                       |
| GET    | `/api/v1/admin/payments/:id`            | Chi tiết payment                | Admin                       |

#### 2.4.3 Data Models

```typescript
model Payment {
  id              String   @id @default(uuid())
  orderId         String   @unique
  order           Order    @relation(fields: [orderId], references: [id])

  method          PaymentMethod
  status          PaymentStatus @default(PENDING)

  amount          Decimal  @db.Decimal(12, 2)
  currency        String   @default("VND")

  // Stripe-specific
  stripePaymentIntentId String? @unique
  stripeSessionId String?

  transactionId   String?  @unique
  gatewayResponse Json?    // Full response from Stripe

  paidAt          DateTime?
  failedAt        DateTime?
  failureReason   String?

  metadata        Json?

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

enum PaymentMethod {
  STRIPE_CARD    // Stripe card
  BANK_TRANSFER  // Manual (optional)
  COD            // Cash on Delivery (optional)
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  CANCELLED
  REFUNDED
}

enum RefundStatus {
  PENDING
  COMPLETED
  FAILED
}
```

#### 2.4.4 Stripe Payment Flow (Detailed)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     STRIPE PAYMENT FLOW                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  1. Frontend: Order Created (status=PENDING)                        │
│     ├─ POST /api/v1/payments/stripe/create-intent                  │
│     └─ Payload: { orderId, amount, currency }                      │
│                      ↓                                               │
│  2. Backend: Create PaymentIntent                                    │
│     ├─ Validate order exists & amount matches                       │
│     ├─ stripe.paymentIntents.create({                              │
│     │   amount: totalAmount * 100, // cents                         │
│     │   currency: "vnd",                                           │
│     │   metadata: { orderId, userId }                              │
│     │ })                                                            │
│     ├─ Save paymentIntentId to Payment record                       │
│     └─ Return { clientSecret }                                      │
│                      ↓                                               │
│  3. Frontend: Stripe.js Initialize                                   │
│     ├─ Create CardElement / PaymentElement                          │
│     ├─ Mount to DOM                                                 │
│     └─ Ready for user input                                         │
│                      ↓                                               │
│  4. User: Enter Card Details                                         │
│     ├─ Fill in: card number, expiry, CVC                            │
│     ├─ (Card data stays in Stripe, never touches your server)       │
│     └─ Click "Pay Now"                                              │
│                      ↓                                               │
│  5. Frontend: Confirm Payment                                        │
│     ├─ stripe.confirmCardPayment(clientSecret, {                   │
│     │   payment_method: { card: cardElement, ... }                 │
│     │ })                                                            │
│     └─ Stripe processes payment                                     │
│                      ↓                                               │
│     ┌─────────────────┬──────────────────┬──────────────────┐       │
│     ↓ (succeeded)     ↓ (requires_action)↓ (error)          │       │
│                                                               │
│  6a. Success Branch:                    6b. 3D Secure:      6c. Error:
│     ├─ Return status='succeeded'            ├─ Show modal     ├─ Show error
│     └─ POST /confirm                        ├─ Complete auth  └─ Let retry
│                      ↓                      └─ Retry confirm
│  6. Backend: Confirm Status
│     ├─ Verify paymentIntent status
│     ├─ Update Payment.status = PAID
│     ├─ Update Order.status = CONFIRMED
│     ├─ Release reserved inventory
│     └─ Send confirmation email
│                      ↓
│  7. Stripe Webhook (Async) - Reliability Layer
│     ├─ Event: payment_intent.succeeded
│     ├─ Verify signature
│     ├─ Update Payment if not already
│     └─ Idempotent (same event processed safely)
│                      ↓
│  8. Frontend: Order Confirmation
│     ├─ Redirect to /orders/{orderId}
│     ├─ Show success message
│     └─ Email already sent by backend
│                                                               │
└─────────────────────────────────────────────────────────────────────┘
```

#### 2.4.5 Stripe Integration Details

```typescript
// Stripe Configuration
interface StripeConfig {
  publishableKey: string; // Public key (frontend)
  secretKey: string; // Secret key (backend env)
  webhookSecret: string; // Webhook signing secret
}

// Create Payment Intent (Backend)
const paymentIntent = await stripe.paymentIntents.create({
  amount: Math.round(order.totalAmount * 100), // VND, no decimals
  currency: 'vnd',
  metadata: {
    orderId: order.id,
    userId: order.userId,
  },
  description: `Order ${order.orderCode}`,
  customer: stripeCustomerId, // optional
  statement_descriptor: 'E-COMMERCE STORE',
});

// Confirm Payment (Frontend with Stripe.js)
const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: {
    card: cardElement,
    billing_details: {
      name: user.fullName,
      email: user.email,
      phone: user.phone,
    },
  },
});

// Handle Payment Status
switch (paymentIntent.status) {
  case 'succeeded':
    // Payment successful → confirm on backend
    await confirmPayment(orderId);
    break;
  case 'requires_action':
    // 3D Secure required → show modal
    await handleAction(clientSecret);
    break;
  case 'processing':
    // Wait for webhook or poll
    pollPaymentStatus();
    break;
  case 'requires_payment_method':
    // Ask user to re-enter card
    showErrorMessage('Payment method required');
    break;
}

// Webhook Handler (Backend)
const event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);

switch (event.type) {
  case 'payment_intent.succeeded':
    const intent = event.data.object;
    await updatePaymentStatus(intent.id, 'PAID');
    await updateOrderStatus(intent.metadata.orderId, 'CONFIRMED');
    break;
  case 'payment_intent.payment_failed':
    await updatePaymentStatus(intent.id, 'FAILED');
    await releaseReservedInventory(intent.metadata.orderId);
    break;
  case 'charge.refunded':
    await handleRefund(event.data.object);
    break;
}
```

#### 2.4.6 Stripe Payment Intent Status Transitions

```
┌─────────────────────────────┐
│  requires_payment_method    │  Initial state
└──────────────┬──────────────┘
               ↓
    ┌──────────────────────┐
    │ requires_confirmation │  Waiting for client confirmation
    └──────┬───────────────┘
           ↓
    ┌──────────────────────┐
    │  requires_action     │  3D Secure / SCA needed
    └──────┬───────────────┘
           ↓ (Customer completes auth)
    ┌──────────────────────┐
    │   processing         │  Being processed
    └──────┬───────────────┘
           ├─→ ┌──────────────┐
           │   │  succeeded   │ ✓ SUCCESS
           │   └──────────────┘
           │
           └─→ ┌──────────────┐
               │ requires_capture │ Manual capture mode
               └──────┬───────────┘
                      └─→ Auto-capture via API

                     ┌──────────────┐
                     │   canceled   │ Cancelled
                     └──────────────┘
```

#### 2.4.7 Error Handling & Retry Logic

```typescript
// Client-side error handling
const handlePaymentError = (error) => {
  if (error.type === 'card_error') {
    // Card declined, expired, etc
    showError(`Card Error: ${error.message}`);
  } else if (error.type === 'validation_error') {
    // Invalid form data
    showError(`Form Error: ${error.message}`);
  } else if (error.type === 'rate_limit_error') {
    // Too many requests
    showError('Too many attempts. Please wait before trying again.');
  } else {
    // Network or other error
    showError('An unexpected error occurred. Please try again.');
  }
};

// Server-side retry logic
const createPaymentWithRetry = async (orderId, maxRetries = 3) => {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await stripe.paymentIntents.create({
        // ... config
      });
    } catch (error) {
      lastError = error;
      if (error.statusCode === 429) {
        // Rate limit - wait before retry
        await delay(1000 * (i + 1));
      } else if (!isRetryableError(error)) {
        // Non-retryable error - throw immediately
        throw error;
      }
    }
  }
  throw lastError;
};

// Idempotency key prevents duplicate charges
const idempotencyKey = `order_${orderId}_${Date.now()}`;
const paymentIntent = await stripe.paymentIntents.create(
  {
    /* ... */
  },
  { idempotencyKey },
);
```

#### 2.4.8 Webhook Signature Verification (Critical for Security)

```typescript
// MUST verify signature before processing
const verifyWebhookSignature = (body, signature) => {
  try {
    return stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    logger.error('Webhook signature verification failed', { error });
    throw new Error('Invalid webhook signature');
  }
};

// POST /api/v1/webhooks/stripe
@Post('/stripe')
async handleStripeWebhook(
  @Body() body: string,
  @Headers('stripe-signature') sig: string
) {
  const event = this.verifyWebhookSignature(body, sig);

  // Log webhook receipt
  logger.info('Webhook received', { eventType: event.type, eventId: event.id });

  // Process event (idempotent)
  await this.processWebhookEvent(event);

  // Always return 200 OK to Stripe
  return { received: true };
}
```

#### 2.4.9 Refund Processing

```typescript
// Admin initiates refund
@Post('/admin/refunds/:paymentId')
async createRefund(
  @Param('paymentId') paymentId: string,
  @Body() { amount, reason }: RefundRequest
) {
  const payment = await Payment.findById(paymentId);

  if (payment.status !== 'PAID') {
    throw new Error('Only paid payments can be refunded');
  }

  // Create refund via Stripe
  const stripeRefund = await stripe.refunds.create({
    payment_intent: payment.stripePaymentIntentId,
    amount: Math.round(amount * 100),
    reason: reason,
  });

  // Save refund record
  const refund = await Refund.create({
    paymentId,
    amount,
    reason,
    stripeRefundId: stripeRefund.id,
    status: 'PENDING',
  });

  // Update payment status if fully refunded
  if (stripeRefund.amount === payment.amount * 100) {
    await payment.update({ status: 'REFUNDED' });
  }

  // Release inventory back to stock
  const order = await Order.findById(payment.orderId);
  for (const item of order.items) {
    await Inventory.increment(item.productId, item.quantity);
  }

  return refund;
}
```

#### 2.4.10 Business Rules

- **Payment Intent expiration:** 24 hours
- **Currency:** VND (Vietnam Dong) - 0 decimal places
- **PCI Compliance:** Never handle raw card data on server
- **Idempotency:** Use orderId as key to prevent duplicates
- **Webhook verification:** MUST verify signature
- **Retry logic:** Automatic for network errors, not for card declines
- **Refund logic:**
  - Full refund if order not shipped
  - Partial refund for partial returns
  - Refund → Release inventory

#### 2.4.11 Acceptance Criteria

- [ ] Create PaymentIntent from order
- [ ] Confirm payment with Stripe Checkout/Elements
- [ ] Handle successful payment → update order status
- [ ] Handle failed payment → release inventory
- [ ] Webhook signature verification working
- [ ] Process refunds via Stripe API
- [ ] Reconciliation with Stripe dashboard
- [ ] All payment scenarios tested (success, 3DS, decline, network error)
- [ ] Error handling comprehensive
- [ ] Idempotency prevents duplicate charges

---

### 2.5 FEAT-E05: Order Management (Customer View)

#### 2.5.1 API Endpoints

| Method | Endpoint                            | Description             | Auth   |
| ------ | ----------------------------------- | ----------------------- | ------ |
| GET    | `/api/v1/orders`                    | Danh sách đơn hàng      | Bearer |
| GET    | `/api/v1/orders/:id`                | Chi tiết đơn hàng       | Bearer |
| GET    | `/api/v1/orders/:id/tracking`       | Shipping tracking       | Bearer |
| PUT    | `/api/v1/orders/:id/cancel`         | Hủy đơn (PENDING only)  | Bearer |
| POST   | `/api/v1/orders/:id/return-request` | Yêu cầu return/refund   | Bearer |
| GET    | `/api/v1/orders/:id/return-status`  | Status return           | Bearer |
| POST   | `/api/v1/orders/:id/review`         | Submit review for order | Bearer |

#### 2.5.2 Features

- Danh sách đơn với filter (status, date range)
- Order detail với tất cả items, prices, timeline
- Cancel order (PENDING status only)
- Track order status changes
- Request return (within 30 days)
- View return status

---

### 2.6 FEAT-E06: Customer Account Management

#### 2.6.1 API Endpoints

| Method | Endpoint                   | Description           | Auth   |
| ------ | -------------------------- | --------------------- | ------ |
| GET    | `/api/v1/profile`          | Get user profile      | Bearer |
| PUT    | `/api/v1/profile`          | Update profile        | Bearer |
| PUT    | `/api/v1/profile/password` | Change password       | Bearer |
| POST   | `/api/v1/profile/avatar`   | Upload avatar         | Bearer |
| DELETE | `/api/v1/profile`          | Delete account (soft) | Bearer |

#### 2.6.2 Features

- View & edit profile (name, email, phone, avatar)
- Change password với old password verification
- Upload & crop avatar
- Delete account (soft delete)

---

### 2.7 FEAT-E07: Product Reviews & Ratings

#### 2.7.1 API Endpoints

| Method | Endpoint                            | Description         | Auth   |
| ------ | ----------------------------------- | ------------------- | ------ |
| GET    | `/api/v1/products/:id/reviews`      | Get product reviews | Public |
| POST   | `/api/v1/products/:id/reviews`      | Create review       | Bearer |
| PUT    | `/api/v1/reviews/:id`               | Update review       | Bearer |
| DELETE | `/api/v1/reviews/:id`               | Delete review       | Bearer |
| POST   | `/api/v1/reviews/:id/helpful`       | Mark helpful        | Bearer |
| GET    | `/api/v1/admin/reviews`             | List all reviews    | Admin  |
| PATCH  | `/api/v1/admin/reviews/:id/approve` | Approve review      | Admin  |

#### 2.7.2 Data Models

```typescript
model Review {
  id              String   @id @default(uuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])

  productId       String
  product         Product  @relation(fields: [productId], references: [id])

  orderItemId     String   @unique
  orderItem       OrderItem @relation(fields: [orderItemId], references: [id])

  rating          Int      // 1-5
  title           String?
  content         String?  @db.Text
  images          String[]

  isVerified      Boolean  @default(false)
  isApproved      Boolean  @default(true)

  helpfulCount    Int      @default(0)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

#### 2.7.3 Business Rules

- Only allow review if order status = DELIVERED
- Only one review per order item
- Auto-verify reviews from delivered orders
- Admin can moderate/reject reviews

---

### 2.8 FEAT-E08: Promotions & Discounts

#### 2.8.1 API Endpoints

| Method | Endpoint                    | Description          | Auth   |
| ------ | --------------------------- | -------------------- | ------ |
| POST   | `/api/v1/admin/coupons`     | Create coupon        | Admin  |
| GET    | `/api/v1/admin/coupons`     | List coupons         | Admin  |
| PUT    | `/api/v1/admin/coupons/:id` | Update coupon        | Admin  |
| DELETE | `/api/v1/admin/coupons/:id` | Delete coupon        | Admin  |
| POST   | `/api/v1/admin/combos`      | Create combo         | Admin  |
| GET    | `/api/v1/combos`            | List combos (public) | Public |
| PUT    | `/api/v1/admin/combos/:id`  | Update combo         | Admin  |

#### 2.8.2 Data Models

```typescript
model Coupon {
  id              String   @id @default(uuid())
  code            String   @unique
  name            String

  type            CouponType  // PERCENTAGE, FIXED, FREE_SHIP
  discountValue   Decimal  @db.Decimal(12, 2)
  maxDiscount     Decimal? @db.Decimal(12, 2)  // For percentage
  minOrderValue   Decimal? @db.Decimal(12, 2)

  usageLimit      Int?
  usageCount      Int      @default(0)
  perUserLimit    Int      @default(1)

  isActive        Boolean  @default(true)
  startAt         DateTime?
  endAt           DateTime?

  orders          Order[]
}

enum CouponType {
  PERCENTAGE
  FIXED
  FREE_SHIP
}
```

---

### 2.9 FEAT-E09: Admin Dashboard - Analytics

#### 2.9.1 API Endpoints

| Method | Endpoint                            | Description               | Auth  |
| ------ | ----------------------------------- | ------------------------- | ----- |
| GET    | `/api/v1/admin/analytics/dashboard` | KPI overview              | Admin |
| GET    | `/api/v1/admin/analytics/sales`     | Sales report (date range) | Admin |
| GET    | `/api/v1/admin/analytics/customers` | Customer metrics          | Admin |
| GET    | `/api/v1/admin/analytics/inventory` | Stock report              | Admin |
| GET    | `/api/v1/admin/analytics/payments`  | Payment analytics         | Admin |

#### 2.9.2 KPI Metrics

```typescript
interface DashboardKPI {
  totalRevenue: {
    today: number;
    thisMonth: number;
    allTime: number;
  };
  totalOrders: {
    new: number;
    completed: number;
    failed: number;
  };
  totalCustomers: {
    new: number;
    returning: number;
  };
  conversionRate: number; // Cart → Order
  avgOrderValue: number;
  topProducts: Product[];
  topCategories: Category[];
  revenueChart: ChartData;
  orderStatusChart: ChartData;
}
```

---

### 2.10 FEAT-E10: Admin Dashboard - Product Management

#### 2.10.1 API Endpoints

| Method | Endpoint                     | Description                | Auth  |
| ------ | ---------------------------- | -------------------------- | ----- |
| POST   | `/api/v1/admin/products`     | Create product             | Admin |
| GET    | `/api/v1/admin/products`     | List products (admin view) | Admin |
| PUT    | `/api/v1/admin/products/:id` | Update product             | Admin |
| DELETE | `/api/v1/admin/products/:id` | Delete product (soft)      | Admin |
| POST   | `/api/v1/admin/inventory`    | Update inventory           | Admin |
| GET    | `/api/v1/admin/inventory`    | View inventory             | Admin |

#### 2.10.2 Features

- Product CRUD
- Variant management
- Inventory tracking & history
- Category management
- Brand management
- Bulk operations

---

### 2.11 FEAT-E11: Admin Dashboard - Order Management

#### 2.11.1 API Endpoints

| Method | Endpoint                          | Description     | Auth  |
| ------ | --------------------------------- | --------------- | ----- |
| GET    | `/api/v1/admin/orders`            | List all orders | Admin |
| GET    | `/api/v1/admin/orders/:id`        | Order detail    | Admin |
| PATCH  | `/api/v1/admin/orders/:id/status` | Update status   | Admin |
| POST   | `/api/v1/admin/orders/:id/refund` | Process refund  | Admin |
| POST   | `/api/v1/admin/orders/:id/note`   | Add note        | Admin |

#### 2.11.2 Features

- Danh sách đơn với filter (status, date, customer)
- Chi tiết đơn hàng (items, payment, shipping)
- Update trạng thái đơn
- Process refunds
- Add internal notes

---

### 2.12 FEAT-E12: Admin Dashboard - Customer Management

#### 2.12.1 API Endpoints

| Method | Endpoint                             | Description     | Auth  |
| ------ | ------------------------------------ | --------------- | ----- |
| GET    | `/api/v1/admin/customers`            | List customers  | Admin |
| GET    | `/api/v1/admin/customers/:id`        | Customer detail | Admin |
| PUT    | `/api/v1/admin/customers/:id`        | Update customer | Admin |
| PATCH  | `/api/v1/admin/customers/:id/status` | Change status   | Admin |

#### 2.12.2 Features

- Danh sách khách hàng
- Chi tiết khách (profile, orders, addresses)
- Suspend/Active account
- Analytics per customer

---

### 2.13 FEAT-E13: Admin Dashboard - Settings

#### 2.13.1 API Endpoints

| Method | Endpoint                        | Description        | Auth       |
| ------ | ------------------------------- | ------------------ | ---------- |
| GET    | `/api/v1/admin/settings`        | Get settings       | Admin      |
| PATCH  | `/api/v1/admin/settings/:key`   | Update setting     | Admin      |
| GET    | `/api/v1/admin/settings/stripe` | Get Stripe config  | SuperAdmin |
| PATCH  | `/api/v1/admin/settings/stripe` | Update Stripe keys | SuperAdmin |

#### 2.13.2 Features

- Store settings (name, logo, contact)
- Shipping configuration
- Tax settings
- Payment gateway config (Stripe)
- Email templates

---

## 3. Complete Dependency Graph

### 3.1 Feature Dependencies

```
FOUNDATION (Sprint 0)
├─ F0: Infrastructure (DB, Redis, Cache)
├─ F1: Authentication & RBAC
├─ F2: Configuration Management
└─ (Blocks everything else)
        ↓
┌───────────────────────────────────────────┐
│                                           │
E01: Product Catalog ──┐                   │
(Core product data)    │                   │
        ↓              │                   │
E02: Shopping Cart ────┤                   │
        ↓              │                   │
E03: Checkout ─────────┤──→ E04: Payment ──┤
(Create Order)         │     (Stripe)      │
        ↓              │        ↓          │
E05: Order Mgmt ───────┤    E11: Admin ────┤
                       │     Orders        │
E06: Account ──────────┤                   │
E07: Reviews ──────────┤                   │
                       │                   │
E08: Promotions ───────┤                   │
(Coupons, Combos)      │                   │
        ↓              │                   │
Cart (validate coupon) │                   │
                       │                   │
E09: Admin Analytics ──┤                   │
(Reports based on data)│                   │
                       │                   │
E10: Admin Products ───┤                   │
E12: Admin Customers ──┘                   │
E13: Admin Settings ────────────────────────┘
```

### 3.2 Sprint Timeline

| Sprint | Features                                      | Duration  | Dependencies |
| ------ | --------------------------------------------- | --------- | ------------ |
| 0      | Infrastructure, Auth, Config                  | 5-7 days  | None         |
| 1      | Product Catalog, Categories, Brands           | 5-7 days  | Sprint 0     |
| 2      | Cart, Checkout, Address Management            | 5-7 days  | Sprint 1     |
| 3      | **Stripe Payment Integration**                | 7-10 days | Sprint 2     |
| 4      | Orders, Reviews, Promotions                   | 5-7 days  | Sprint 3     |
| 5      | Admin Dashboard (Products, Orders, Analytics) | 7-10 days | Sprint 4     |
| 6      | Testing, Deployment, Polish                   | 5-7 days  | Sprint 5     |

**Total:** 6-7 weeks

---

## 4. API Specification Summary

### 4.1 Total Endpoints: 80+

**Public (30+):**

- Products: 7
- Categories/Brands: 3
- Cart: 7
- Orders (view only): 3
- Reviews: 1
- Search: 1
- Config: 8+

**Authenticated (20+):**

- Cart management: 8
- Checkout: 4
- Orders: 7
- Account: 5
- Reviews: 2
- Address: 4

**Admin (20+):**

- Products: 8
- Inventory: 3
- Orders: 5
- Customers: 4
- Coupons: 4
- Analytics: 5
- Settings: 4
- Payments: 3

**Webhooks (1):**

- Stripe webhook: 1

### 4.2 Standard Response Format

```typescript
// Success
{
  statusCode: 200,
  success: true,
  message: "Operation successful",
  data: { ... },
  timestamp: "2024-03-08T10:30:00Z"
}

// Error
{
  statusCode: 400,
  success: false,
  error: {
    code: "INVALID_INPUT",
    message: "Email already exists",
    details: [{ field: "email", reason: "UNIQUE_VIOLATION" }]
  },
  timestamp: "2024-03-08T10:30:00Z"
}

// Pagination
{
  statusCode: 200,
  success: true,
  data: [ ... ],
  pagination: {
    page: 1,
    pageSize: 20,
    total: 150,
    totalPages: 8
  },
  timestamp: "2024-03-08T10:30:00Z"
}
```

---

## 5. Database Schema

### 5.1 Core Models (20+)

**User & Auth:**

- User
- AuthAccount (for OAuth providers)

**Products:**

- Product
- ProductVariant
- Category
- Brand
- Tag
- Inventory
- InventoryLog

**Orders:**

- Order
- OrderItem
- Cart
- CartItem

**Payments:**

- Payment
- Refund
- Coupon
- Combo
- ComboCategory
- ComboItem

**Reviews:**

- Review

**Address:**

- Address

---

## 6. Technology Stack

### 6.1 Backend

| Layer      | Technology           |
| ---------- | -------------------- |
| Runtime    | Node.js + TypeScript |
| Framework  | NestJS               |
| Database   | PostgreSQL + Prisma  |
| Cache      | Redis                |
| Auth       | JWT + Passport       |
| Payment    | Stripe SDK           |
| Jobs       | Bull (async tasks)   |
| Validation | Zod/Joi              |
| Testing    | Jest + Supertest     |

### 6.2 Frontend (Ecommerce)

| Layer     | Technology              |
| --------- | ----------------------- |
| Framework | React 18+               |
| Build     | Vite                    |
| State     | Zustand/Redux           |
| HTTP      | Axios + React Query     |
| UI        | Tailwind + shadcn/ui    |
| Forms     | React Hook Form         |
| Payment   | @stripe/react-stripe-js |
| Charts    | Recharts                |

### 6.3 Frontend (Admin)

| Layer     | Technology           |
| --------- | -------------------- |
| Framework | React 18+            |
| UI        | Tailwind + shadcn/ui |
| Tables    | TanStack Table       |
| Charts    | Recharts             |
| Forms     | React Hook Form      |

### 6.4 DevOps

| Tool             | Purpose          |
| ---------------- | ---------------- |
| Docker           | Containerization |
| Docker Compose   | Local dev        |
| GitHub Actions   | CI/CD            |
| AWS/DigitalOcean | Cloud hosting    |
| Nginx            | Reverse proxy    |
| PM2              | Process manager  |

---

## 7. Security Checklist

### 7.1 Payment Security

- [ ] PCI DSS compliance (no raw card data on server)
- [ ] HTTPS only for all payment endpoints
- [ ] Webhook signature verification (Stripe-Signature header)
- [ ] Idempotency keys to prevent duplicates
- [ ] Rate limiting on payment endpoints
- [ ] Encrypted Stripe API keys (use env variables)
- [ ] No logging of payment details

### 7.2 General Security

- [ ] SQL injection prevention (Prisma ORM)
- [ ] CSRF protection
- [ ] XSS prevention (Content Security Policy)
- [ ] CORS properly configured
- [ ] JWT token expiration
- [ ] Password hashing (bcrypt)
- [ ] Sensitive data encryption
- [ ] Input validation on all endpoints
- [ ] Output encoding

---

## 8. Acceptance Criteria & Testing

### 8.1 Product Catalog (FEAT-E01)

- [ ] List products with pagination (12/20 per page)
- [ ] Filter by category, brand, price range
- [ ] Full-text search
- [ ] Product detail with image gallery
- [ ] Variant selection with price update
- [ ] Stock display accurate
- [ ] Soft delete preserves purchase history

### 8.2 Shopping Cart (FEAT-E02)

- [ ] Add product to cart (login required)
- [ ] Update quantity with stock validation
- [ ] Remove items or clear cart
- [ ] Coupon validation & application
- [ ] Shipping fee calculated correctly
- [ ] Total price accurate (subtotal - discount + shipping)
- [ ] Cart persists across sessions

### 8.3 Checkout (FEAT-E03)

- [ ] Address selection/creation
- [ ] Shipping method selection
- [ ] Order creation atomic (all-or-nothing)
- [ ] Inventory locked immediately
- [ ] Order code generated (unique, formatted)
- [ ] Order confirmation email sent

### 8.4 Payment (FEAT-E04) ⭐ **CRITICAL**

- [ ] Create PaymentIntent from order
- [ ] Confirm payment with Stripe.js (no card data to server)
- [ ] Handle successful payment → PAID status
- [ ] Handle failed payment → FAILED status, inventory released
- [ ] Handle 3D Secure flow
- [ ] Webhook signature verification working
- [ ] Webhook idempotency (duplicate events handled safely)
- [ ] Process refunds via Stripe API
- [ ] Refund → inventory returned to stock
- [ ] Reconciliation with Stripe dashboard
- [ ] All error scenarios handled (decline, timeout, network error)
- [ ] Idempotency prevents duplicate charges

### 8.5 Order Management (FEAT-E05)

- [ ] List orders with filters
- [ ] Order detail with items, prices, timeline
- [ ] Cancel order (PENDING only)
- [ ] Track order status
- [ ] Request return (within 30 days)

### 8.6 Account (FEAT-E06)

- [ ] View & edit profile
- [ ] Change password (old password verification)
- [ ] Upload avatar
- [ ] Delete account (soft)

### 8.7 Reviews (FEAT-E07)

- [ ] Only allow review if DELIVERED
- [ ] One review per order item
- [ ] Admin can moderate
- [ ] Display reviews on product page

### 8.8 Admin Dashboard

- [ ] Product CRUD working
- [ ] Inventory tracking accurate
- [ ] Order status updates reflected
- [ ] Analytics calculations correct
- [ ] Refund processing works
- [ ] Settings saved and applied

---

## 9. Performance Targets

### 9.1 API SLOs

| Endpoint                 | Target  | Critical |
| ------------------------ | ------- | -------- |
| Product List             | < 100ms | < 200ms  |
| Product Detail           | < 150ms | < 300ms  |
| Add to Cart              | < 50ms  | < 100ms  |
| Create Order             | < 200ms | < 500ms  |
| **Create PaymentIntent** | < 300ms | < 1000ms |
| **Confirm Payment**      | < 500ms | < 2000ms |
| Search                   | < 200ms | < 500ms  |
| Admin Dashboard          | < 500ms | < 2000ms |

### 9.2 System Level

| Metric               | Target              |
| -------------------- | ------------------- |
| Peak QPS             | 10,000+ req/sec     |
| Concurrent Users     | 1,000+ simultaneous |
| Database Connections | 100+ pooled         |
| Cache Hit Rate       | > 80%               |
| Uptime               | 99.9%               |
| Page Load            | < 3 seconds         |

---

## 10. Monitoring & Logging

### 10.1 Key Metrics

```
Payment Success Rate
├─ Target: 99%+
├─ Track by payment method & 3D Secure
└─ Alert if < 95%

Order Fulfillment Time
├─ Target: < 48 hours
└─ Alert if > 72 hours

API Response Time
├─ Target: < 200ms (p95)
└─ Alert if > 500ms

Database Query Time
├─ Target: < 50ms
└─ Alert if > 200ms

Error Rate
├─ Target: < 1%
└─ Alert if > 2%
```

### 10.2 Logging Strategy

```typescript
// Structured logging for every request
logger.info('Payment created', {
  orderId,
  paymentIntentId,
  amount,
  status: 'PENDING',
  timestamp: new Date().toISOString(),
});

// Payment audit trail
auditLog.record({
  action: 'PAYMENT_PROCESSED',
  actor: 'STRIPE_WEBHOOK',
  resource: 'Payment',
  resourceId: paymentId,
  details: { status, amount },
  timestamp: new Date().toISOString(),
});

// Error logging with stack trace
logger.error('Payment failed', {
  orderId,
  reason: error.message,
  code: error.code,
  stack: error.stack,
});
```

---

## 11. Deployment Checklist

### 11.1 Pre-Launch

**Database**

- [ ] PostgreSQL running & backed up
- [ ] Indexes optimized
- [ ] Connection pool configured
- [ ] Replication enabled (if HA)

**Backend**

- [ ] All endpoints documented
- [ ] Error handling comprehensive
- [ ] Logging configured
- [ ] Rate limiting enabled
- [ ] CORS configured
- [ ] Security headers added

**Payment**

- [ ] Stripe production keys configured
- [ ] Webhook endpoint live
- [ ] Webhook signature verified
- [ ] PCI DSS compliance checked
- [ ] Refund process tested

**Frontend**

- [ ] Stripe public key (production)
- [ ] API base URL correct
- [ ] Payment flow E2E tested
- [ ] Error messages user-friendly
- [ ] 3D Secure modal working

**DevOps**

- [ ] CI/CD pipeline green
- [ ] Load balancer configured
- [ ] SSL certificates valid
- [ ] DNS updated
- [ ] CDN configured
- [ ] Monitoring live
- [ ] Log aggregation working

---

## 12. Development Timeline

### Sprint Breakdown

**Sprint 0 (Week 1): Foundation**

- Database setup
- API scaffolding
- Auth implementation
- Stripe account setup

**Sprint 1 (Week 2): Products**

- Product CRUD
- Categories & brands
- Product variants
- Inventory system

**Sprint 2 (Week 3): Cart & Checkout**

- Shopping cart
- Address management
- Order creation
- Cart → Order flow

**Sprint 3 (Week 4): Payment**

- Stripe Payment Intent
- Webhook handling
- Payment confirmation
- Refund processing

**Sprint 4 (Week 5): Reviews & Promotions**

- Review system
- Coupons
- Combos
- Customer account

**Sprint 5 (Week 6): Admin Dashboard**

- Product management
- Order management
- Customer management
- Analytics dashboard

**Sprint 6 (Week 7): Testing & Launch**

- Load testing
- Security audit
- Payment scenario testing
- Performance optimization

---

## 13. Critical Success Factors

### 13.1 Payment Integration (Most Critical)

❗ **Stripe implementation is complex - allocate extra time & resources**

Key focus areas:

- Client-side security (Stripe.js, no card data)
- Webhook signature verification
- Error handling for all scenarios
- 3D Secure support
- Idempotency to prevent duplicates
- Comprehensive testing of all payment paths

### 13.2 Data Integrity

- Atomic transactions for order creation
- Inventory locking prevents overselling
- Soft deletes preserve history
- Audit logging for compliance

### 13.3 User Experience

- Fast checkout (< 30 seconds)
- Clear error messages
- Multiple payment methods
- Mobile-friendly interface

---

## 14. Version History

| Version | Date       | Changes                                                                        |
| ------- | ---------- | ------------------------------------------------------------------------------ |
| 1.0     | 08/03/2026 | Initial specification for E-Commerce platform with complete Stripe integration |

---

**Status:** 🟢 Ready for Development
**Last Updated:** 08/03/2026
**Next Review:** After Sprint 0 Completion
