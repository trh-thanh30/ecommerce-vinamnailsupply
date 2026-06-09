import type { AdminOrderProductSuggestion } from '@/app/features/orders/api/order.api';
import type { Order, OrderStatus, PaymentMethod, PaymentStatus } from '@repo/shared';

export type DraftItem = AdminOrderProductSuggestion & {
  key: string;
  quantity: number;
  unit_price: number;
};

export type AdminOrderFormState = {
  customer_id: string;
  address_id: string;
  receiver_name: string;
  email: string;
  receiver_phone: string;
  shipping_address: string;
  zip_code: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  save_address: boolean;
  discount_amount: number;
  shipping_fee: number;
  note: string;
};

export type OfflineCustomerState = {
  email: string;
  full_name: string;
  phone: string;
  address: string;
  postcode: string;
  customer_tier: 'MEMBER' | 'WHOLESALE';
};

export type AdminOrderConfirmationState = {
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  transaction_id: string;
};

export type AdminOrderCreateErrors = Record<string, string | undefined>;

export type CreatedAdminOrder = Order;
