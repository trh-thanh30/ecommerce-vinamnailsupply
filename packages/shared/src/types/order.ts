export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'DUPLICATE'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type PaymentMethod =
  | 'STRIPE'
  | 'PAYPAL'
  | 'BANK_TRANSFER'
  | 'CASH_ON_DELIVERY'
  | 'CASH'
  | 'CARD';
export type OrderSource = 'CLIENT' | 'ADMIN';
export type FulfillmentMethod = 'SHIPPING' | 'PICKUP';
export type OrderRefundType = 'FULL' | 'PARTIAL';
export type OrderRefundStatus = 'PENDING' | 'PROCESSING' | 'MANUAL_REVIEW' | 'COMPLETED' | 'FAILED';
export type OrderItemRefundStatus = 'NONE' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
export type OrderRefundSummaryStatus = 'NONE' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
export type OrderItemFulfillmentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'SHIPPABLE'
  | 'PARTIALLY_CANCELLED'
  | 'CANCELLED'
  | 'SHIPPING'
  | 'DELIVERED';
export type OutOfStockAction = 'REFUND_AND_SHIP_REMAINDER' | 'CONTACT_CUSTOMER';

export type TaxMode = 'EXCLUDED' | 'INCLUDED';

export interface Payment {
  id: string;
  order_id: string;
  status: PaymentStatus;
  payment_method: PaymentMethod;
  amount: number;
  payment_intent_id?: string | null;
  checkout_session_id?: string | null;
  payment_link_url?: string | null;
  payment_link_expires_at?: Date | string | null;
  payment_link_generated_at?: Date | string | null;
  payment_link_next_generate_at?: Date | string | null;
  payment_link_server_now?: Date | string | null;
  payment_link_server_received_at?: Date | string | null;
  client_secret?: string | null;
  transaction_id?: string | null;
  gateway_ref?: string | null;
  group_ref?: string | null;
  paid_at?: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string | null;
  variant_id?: string | null;
  combo_id?: string | null;
  name: string;
  sku?: string | null;
  attributes?: Record<string, unknown>;
  image_url?: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  line_note?: string | null;
  position: number;
  refund_status?: OrderItemRefundStatus;
  refunded_qty?: number;
  refunded_amount?: number | null;
  cancelled_qty?: number;
  shipped_qty?: number;
  delivered_qty?: number;
  fulfillment_status?: OrderItemFulfillmentStatus;
  tax_category_id?: string | null;
  tax_category_code?: string | null;
  tax_category_name?: string | null;
  tax_rate?: number | string;
  tax_amount?: number | string;
  tax_label?: string;
  created_at?: Date | string;
  updated_at?: Date | string;
  product?: {
    slug?: string | null;
  } | null;
}

export interface OrderRefundItem {
  id: string;
  order_refund_id: string;
  order_item_id: string;
  quantity: number;
  refund_amount: number;
  reason?: string | null;
  return_to_inventory?: boolean;
  restock_quantity?: number;
  created_at?: Date | string;
  order_item?: OrderItem;
}

export interface OrderRefund {
  id: string;
  order_refund_code: string;
  order_id: string;
  payment_id?: string | null;
  refund_type: OrderRefundType;
  reason: string;
  refund_amount: number;
  stripe_refund_id?: string | null;
  notify_customer?: boolean;
  processed_by?: string | null;
  status: OrderRefundStatus;
  failure_reason?: string | null;
  created_at: Date | string;
  updated_at: Date | string;
  items?: OrderRefundItem[];
  order?: Pick<
    Order,
    | 'id'
    | 'order_code'
    | 'invoice_number'
    | 'status'
    | 'refund_status'
    | 'receiver_name'
    | 'receiver_phone'
    | 'total_amount'
    | 'created_at'
  >;
  payment?: Payment | null;
  processor?: {
    id: string;
    email: string;
    full_name?: string | null;
  } | null;
}

export interface Order {
  id: string;
  order_code: string;
  invoice_number: string | null;
  invoice_issued_at?: Date | string | null;
  invoice_status?: InvoiceStatus;
  can_download_invoice?: boolean;
  metadata?: OrderMetadata | null;
  seller_name?: string | null;
  seller_phone?: string | null;
  user_id?: string | null;
  address_id?: string | null;
  coupon_id?: string | null;
  status: OrderStatus;
  source?: OrderSource;
  fulfillment_method?: FulfillmentMethod;
  customer_id?: string | null;
  created_by_id?: string | null;
  refund_status?: OrderRefundSummaryStatus;
  out_of_stock_action?: OutOfStockAction;
  receiver_name?: string | null;
  email?: string | null;
  receiver_phone?: string | null;
  shipping_address?: string | null;
  zip_code?: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  vat_amount?: number;
  vat_rate?: number | string;
  vat_enabled?: boolean;
  vat_label?: string;
  tax_mode?: TaxMode;
  total_amount: number;
  note?: string | null;
  cancel_reason?: string | null;
  confirmed_at?: Date | string | null;
  shipped_at?: Date | string | null;
  delivered_at?: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  items?: OrderItem[];
  payments?: Payment[];
  refunds?: OrderRefund[];
  invoice_number_changes?: InvoiceNumberChange[];
  user?: {
    id: string;
    email: string;
    full_name?: string | null;
  } | null;
  customer?: {
    id: string;
    email?: string | null;
    user?: {
      id: string;
      email: string;
      full_name?: string | null;
    } | null;
  } | null;
  address?: {
    email?: string | null;
  } | null;
  created_by?: {
    id: string;
    email: string;
    full_name?: string | null;
  } | null;
}

export type InvoiceStatus = 'ISSUED' | 'NOT_ISSUED';
export type OrderCodePrefix = 'ORD' | 'VNT' | 'INV';
export type InvoiceEmailDeliveryStatus = 'QUEUED' | 'SENT' | 'FAILED' | 'STALE';

export interface InvoiceEmailMetadata {
  status?: InvoiceEmailDeliveryStatus;
  trackingId?: string;
  lastQueuedAt: string;
  lastSentAt?: string;
  lastFailedAt?: string;
  invoiceNumber: string;
  lastQueuedBy: {
    userId: string;
    displayName: string;
  };
  recipient: string;
  revisionId?: string;
  staleAt?: string;
  staleReason?: string;
}

export interface InvoiceCorrectionMetadata {
  revisionId: string;
  invoiceNumber: string;
  requiredAt: string;
  requiredBy: {
    userId: string;
    displayName: string;
  };
  reason: string;
  changedFields: string[];
}

export interface OrderMetadata {
  invoiceEmail?: InvoiceEmailMetadata;
  invoiceCorrection?: InvoiceCorrectionMetadata;
  cancellation?: {
    previousStatus: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPING';
    cancelledAt?: string;
    restoredAt?: string;
  };
  editHistory?: OrderEditHistoryEntry[];
  [key: string]: unknown;
}

export type OrderEditChangeType =
  | 'ORDER_ITEMS'
  | 'CUSTOMER_INFO'
  | 'SHIPPING_ADDRESS'
  | 'PRICING'
  | 'ORDER_NOTE'
  | 'INVENTORY_RECONCILIATION'
  | 'PAYMENT_RECONCILIATION'
  | 'PAYMENT_METHOD'
  | 'ORDER_DATE'
  | 'INVOICE_CORRECTION';

export type OrderEditScalarValue = string | number | boolean | null;

export interface OrderEditFieldChange {
  before: OrderEditScalarValue;
  after: OrderEditScalarValue;
}

export interface OrderEditHistoryEntry {
  id: string;
  type: OrderEditChangeType;
  actor: {
    userId: string;
    displayName: string;
  };
  reason: string;
  changes: Record<string, OrderEditFieldChange>;
  createdAt: string;
}

export interface AdminOrderEditImpact {
  inventory: boolean;
  payment: boolean;
  invoice: boolean;
}

export interface AdminOrderEditCapability {
  can_edit: boolean;
  blocked_reason: string | null;
  editable_fields: string[];
  impacts: AdminOrderEditImpact;
  warnings: string[];
}

export interface AdminOrderEditDetail {
  order: Order;
  capability: AdminOrderEditCapability;
}

export interface AdminOrderEditPreview extends AdminOrderEditCapability {
  changed_fields: string[];
}

export interface InvoiceNumberChange {
  id: string;
  previous_number: string | null;
  new_number: string;
  reason: string;
  created_at: Date | string;
  changed_by?: {
    id: string;
    email: string;
    full_name?: string | null;
  };
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  order_code?: string;
  status?: OrderStatus;
  source?: OrderSource;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
  minItems?: number;
  min_total_amount?: number;
  max_total_amount?: number;
  paymentStatus?: string;
  paymentMethod?: string;
  invoiceStatus?: InvoiceStatus;
  orderCodePrefix?: OrderCodePrefix;
}

export interface GlobalOrderStats {
  total: number;
  total_revenue: number;
  pending: number;
  confirmed: number;
  processing: number;
  shipping: number;
  delivered: number;
  cancelled: number;
  refunded: number;
}

export interface OrderRefundStats {
  total: number;
  total_amount: number;
  pending: number;
  processing: number;
  manual_review: number;
  completed: number;
  failed: number;
  full: number;
  partial: number;
  active: number;
  active_amount: number;
  completed_amount: number;
  failed_amount: number;
  by_status: Record<OrderRefundStatus, { count: number; amount: number }>;
  by_type: Record<OrderRefundType, { count: number; amount: number }>;
}

export interface PaginatedOrdersResponse {
  success: boolean;
  data: Order[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  meta: {
    timestamp: string;
    version: string;
  };
}

export interface OrderRefundQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: OrderRefundStatus;
  refund_type?: OrderRefundType;
  sort_by?: string;
  sort?: 'asc' | 'desc';
}

export interface PaginatedOrderRefundsResponse {
  success: boolean;
  data: OrderRefund[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  meta: {
    timestamp: string;
    version: string;
  };
}
