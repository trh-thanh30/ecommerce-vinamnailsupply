import type { ManualOrderItem, TaxMode } from '@repo/shared';

export type DraftItem = ManualOrderItem & { key: string };
export type CustomerTier = 'MEMBER' | 'WHOLESALE';
export type FormErrors = Record<string, string | undefined>;

export type EditableItemDraft = {
  key: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  tax_category_id: string;
  tax_amount: number;
};

export type ManualOrderFormState = {
  customer_id: string;
  address_id: string;
  customer_tier: CustomerTier;
  invoice_number: string;
  invoice_date: string;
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
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  vat_enabled: boolean;
  vat_rate: number;
  vat_label: string;
  vat_amount: number;
  tax_mode: TaxMode;
  total_amount: number;
  note: string;
};

export type OfflineCustomerDraft = {
  email: string;
  full_name: string;
  phone: string;
  address: string;
  postcode: string;
  customer_tier: CustomerTier;
};

export const blankManualOrderForm: ManualOrderFormState = {
  customer_id: '',
  address_id: '',
  customer_tier: 'MEMBER',
  invoice_number: '',
  invoice_date: new Date().toISOString().slice(0, 10),
  receiver_name: '',
  email: '',
  receiver_phone: '',
  shipping_address: '',
  zip_code: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  country: 'United Kingdom (UK)',
  postal_code: '',
  subtotal: 0,
  discount_amount: 0,
  shipping_fee: 0,
  vat_enabled: false,
  vat_rate: 0,
  vat_label: 'VAT',
  vat_amount: 0,
  tax_mode: 'INCLUDED',
  total_amount: 0,
  note: '',
};

export const blankOfflineCustomer: OfflineCustomerDraft = {
  email: '',
  full_name: '',
  phone: '',
  address: '',
  postcode: '',
  customer_tier: 'MEMBER',
};
