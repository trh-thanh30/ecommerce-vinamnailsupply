import { type PaginatedResponse } from './common';

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku: string;
  barcode: string | null;
  price: number;
  wholesale_price?: number | null;
  cost_price: number | null;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  display_price?: number;
  display_compare_price?: number | null;
  price_tier?: 'PUBLIC' | 'WHOLESALE';
  attributes: Record<string, string>;
  image_url: string | null;
  is_active: boolean;
  quantity: number;
  min_quantity: number;
  is_tracking: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateProductVariantPayload {
  product_id: string;
  name: string;
  sku?: string; // optional — backend auto-generates if not provided
  barcode?: string;
  price: number;
  wholesale_price?: number;
  cost_price?: number;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  /** Options e.g. [{name: "Color", value: "Red"}] — backend converts to attributes JSON */
  options?: { name: string; value: string }[];
  image_url?: string;
  is_active?: boolean;
  quantity?: number;
  min_quantity?: number;
  is_tracking?: boolean;
}

export type UpdateProductVariantPayload = Partial<CreateProductVariantPayload>;

export interface PaginatedVariantsResponse extends PaginatedResponse<ProductVariant> {}
