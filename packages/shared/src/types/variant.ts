import { type PaginatedResponse } from './common';

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku: string;
  barcode: string | null;
  price: number;
  cost_price: number | null;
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
  cost_price?: number;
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
