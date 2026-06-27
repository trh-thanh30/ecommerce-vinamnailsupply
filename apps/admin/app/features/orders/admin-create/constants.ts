import { DEFAULT_SELLER_NAME, DEFAULT_SELLER_PHONE } from '@repo/shared';
import type { AdminOrderFormState, OfflineCustomerState } from './types';

export function getCurrentDateTimeString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export const BLANK_ADMIN_ORDER_FORM: AdminOrderFormState = {
  fulfillment_method: 'SHIPPING',
  invoice_number: '',
  seller_name: DEFAULT_SELLER_NAME,
  seller_phone: DEFAULT_SELLER_PHONE,
  created_at: getCurrentDateTimeString(),
  customer_id: '',
  address_id: '',
  receiver_name: '',
  email: '',
  receiver_phone: '',
  shipping_address: '',
  zip_code: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  country: 'United Kingdom',
  postal_code: '',
  save_address: true,
  discount_amount: 0,
  shipping_fee: 0,
  payment_type: 'CASH_ON_DELIVERY',
  payment_allocations: {
    CASH: 0,
    CARD: 0,
    BANK_TRANSFER: 0,
  },
  note: '',
};

export const BLANK_OFFLINE_CUSTOMER: OfflineCustomerState = {
  email: '',
  full_name: '',
  phone: '',
  address: '',
  address_line2: '',
  city: '',
  state: '',
  country: 'United Kingdom',
  postcode: '',
  shipping_address: '',
  customer_tier: 'MEMBER',
};

export const ADMIN_ORDER_SUGGESTION_STALE_TIME_MS = 30 * 1000;
