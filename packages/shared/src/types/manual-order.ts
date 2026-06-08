import type { CustomerTier } from '../constants';
import type { TaxMode } from './order';

export type ManualOrderStatus = 'DRAFT' | 'SUBMITTED' | 'VOID';

export interface ManualOrderItem {
  id?: string;
  manual_order_id?: string;
  product_id?: string | null;
  variant_id?: string | null;
  name: string;
  sku?: string | null;
  attributes?: Record<string, unknown> | null;
  image_url?: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  tax_category_id?: string | null;
  tax_category_code?: string | null;
  tax_category_name?: string | null;
  tax_rate?: number;
  tax_amount?: number;
  tax_label?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ManualOrder {
  id: string;
  manual_order_code: string;
  invoice_number: string;
  invoice_date: string;
  status: ManualOrderStatus;
  customer_id: string;
  address_id?: string | null;
  customer_tier: CustomerTier;
  receiver_name: string;
  email: string;
  receiver_phone: string;
  shipping_address: string;
  zip_code: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string | null;
  country?: string;
  postal_code?: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  vat_enabled: boolean;
  vat_rate: number;
  vat_label: string;
  vat_amount: number;
  tax_mode: TaxMode;
  total_amount: number;
  note?: string | null;
  created_by_id: string;
  updated_by_id?: string | null;
  created_at: string;
  updated_at: string;
  items: ManualOrderItem[];
  customer?: {
    id: string;
    username: string;
    email: string;
    phone?: string | null;
    user?: {
      full_name?: string | null;
    } | null;
  };
  address?: {
    id: string;
    address_line1: string;
    address_line2?: string | null;
    city: string;
    state?: string | null;
    postal_code: string;
    country: string;
  } | null;
}

export interface ManualOrderQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: ManualOrderStatus;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
  min_total_amount?: number;
  max_total_amount?: number;
}

export interface PaginatedManualOrdersResponse {
  success: boolean;
  data: ManualOrder[];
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

export interface ManualOrderStats {
  total: number;
  total_amount: number;
  draft: number;
  draft_amount: number;
  submitted: number;
  submitted_amount: number;
  void: number;
  void_amount: number;
}

export interface ManualOrderCustomerSuggestion {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  customer_tier: CustomerTier;
  is_offline: boolean;
  address_id?: string | null;
  address: string;
  postcode: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state?: string | null;
  country: string;
  postal_code: string;
}

export interface ManualOrderProductSuggestion {
  product_id: string;
  variant_id: string | null;
  label: string;
  name: string;
  sku?: string | null;
  image_url?: string | null;
  attributes?: Record<string, unknown> | null;
  unit_price: number;
  quantity_available: number;
  tax_category_id?: string | null;
  tax_category_code?: string | null;
  tax_category_name?: string | null;
  tax_rate: number;
  tax_label: string;
}
