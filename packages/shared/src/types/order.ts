export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type PaymentMethod = 'STRIPE' | 'CASH_ON_DELIVERY';

export type TaxMode = 'EXCLUDED' | 'INCLUDED';

export interface Payment {
  id: string;
  order_id: string;
  status: PaymentStatus;
  payment_method: PaymentMethod;
  amount: number;
  payment_intent_id?: string | null;
  client_secret?: string | null;
  transaction_id?: string | null;
  gateway_ref?: string | null;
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

export interface Order {
  id: string;
  order_code: string;
  user_id?: string | null;
  address_id?: string | null;
  coupon_id?: string | null;
  status: OrderStatus;
  receiver_name: string;
  email?: string | null;
  receiver_phone: string;
  shipping_address: string;
  zip_code: string;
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
  user?: {
    id: string;
    email: string;
    full_name?: string | null;
  };
  customer?: {
    id: string;
    user: {
      id: string;
      email: string;
      full_name?: string | null;
    };
  };
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  order_code?: string;
  status?: OrderStatus;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
  minItems?: number;
  min_total_amount?: number;
  max_total_amount?: number;
  paymentStatus?: string;
  paymentMethod?: string;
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
