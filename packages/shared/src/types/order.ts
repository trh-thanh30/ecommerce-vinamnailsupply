export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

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
  created_at?: Date | string;
  updated_at?: Date | string;
}

export interface Order {
  id: string;
  order_code: string;
  user_id?: string | null;
  address_id?: string | null;
  coupon_id?: string | null;
  status: OrderStatus;
  receiver_name: string;
  receiver_phone: string;
  shipping_address: string;
  zip_code: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  note?: string | null;
  cancel_reason?: string | null;
  confirmed_at?: Date | string | null;
  shipped_at?: Date | string | null;
  delivered_at?: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  items?: OrderItem[];
  user?: {
    id: string;
    email: string;
    full_name?: string | null;
  };
}
