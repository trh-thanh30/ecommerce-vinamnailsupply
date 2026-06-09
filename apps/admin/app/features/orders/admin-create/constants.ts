import type {
  AdminOrderConfirmationState,
  AdminOrderFormState,
  OfflineCustomerState,
} from './types';

export const BLANK_ADMIN_ORDER_FORM: AdminOrderFormState = {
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
  note: '',
};

export const BLANK_OFFLINE_CUSTOMER: OfflineCustomerState = {
  email: '',
  full_name: '',
  phone: '',
  address: '',
  postcode: '',
  customer_tier: 'MEMBER',
};

export const ADMIN_ORDER_SUGGESTION_STALE_TIME_MS = 30 * 1000;

export const BLANK_ADMIN_ORDER_CONFIRMATION: AdminOrderConfirmationState = {
  order_status: 'CONFIRMED',
  payment_status: 'PENDING',
  payment_method: 'CASH_ON_DELIVERY',
  transaction_id: '',
};
