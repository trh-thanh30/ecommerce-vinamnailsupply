import type {
  AdminOrderProductSuggestion,
  AdminOrderShippingQuote,
} from '@/app/features/orders/api/order.api';
import type { Order } from '@repo/shared';

export type AdminOrderPriceBook = 'NORMAL' | 'WHOLESALE';

export type DraftItem = AdminOrderProductSuggestion & {
  key: string;
  order_item_id?: string;
  quantity: number;
  unit_price: number;
  catalog_unit_price: number;
  line_note: string;
};

export type AdminOrderPaymentType =
  | 'CASH'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'STRIPE'
  | 'CASH_ON_DELIVERY'
  | 'MIXED';

export type AdminOrderPaymentAllocations = {
  CASH: number;
  CARD: number;
  BANK_TRANSFER: number;
};

export type AdminOrderFormState = {
  fulfillment_method: 'SHIPPING' | 'PICKUP';
  invoice_number: string;
  seller_name: string;
  seller_phone: string;
  created_at: string;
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
  payment_type: AdminOrderPaymentType;
  payment_allocations: AdminOrderPaymentAllocations;
  note: string;
};

export type OfflineCustomerState = {
  email: string;
  full_name: string;
  phone: string;
  address: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  postcode: string;
  shipping_address: string;
  customer_tier: 'MEMBER' | 'WHOLESALE';
};

export type AdminOrderEditorErrors = Record<string, string | undefined>;
export type OfflineCustomerErrors = Partial<Record<keyof OfflineCustomerState, string>>;

export type CreatedAdminOrder = Order;

export type ShippingFeeSource = 'calculated' | 'manual' | null;

export type ShippingQuoteState = AdminOrderShippingQuote | null;
