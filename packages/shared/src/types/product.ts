import { type ProductStatus } from '../constants';
import {
  type CursorPaginatedResponse,
  type PaginatedResponse,
  type ResponseMetadata,
} from './common';
import { type InventoryItem } from './inventory';
import { type Review } from './review';
import { type CreateProductVariantPayload, type ProductVariant } from './variant';

export interface ProductCategory {
  name: string;
  slug: string;
}

export interface ProductQuantityDiscount {
  coupon_id: string;
  code: string;
  name: string;
  tiers: {
    min_quantity: number;
    discount_value: number;
    max_discount: number | null;
  }[];
}

export interface TaxCategory {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  rate: number | string;
  is_active: boolean;
  is_default: boolean;
  _count?: {
    products?: number;
  };
  created_at?: Date | string;
  updated_at?: Date | string;
}

export interface Product {
  id: string;
  name: string;
  category_name: string;
  brand_name: string;
  slug: string;
  sku: string | null;
  barcode: string | null;
  description: string | null;
  short_desc: string | null;
  base_price: number;
  sale_price: number | null;
  wholesale_price?: number | null;
  cost_price: number | null;
  display_price?: number;
  display_compare_price?: number | null;
  price_tier?: 'PUBLIC' | 'WHOLESALE';
  images: string[];
  image_placeholders?: Record<string, string>;
  weight: number | null;
  is_physical: boolean;
  length: number | null;
  width: number | null;
  height: number | null;
  parcel_type: string | null;
  is_liquid: boolean;
  is_big_size: boolean;
  is_flammable: boolean;
  no_free_shipping: boolean;
  quantity: number;
  tags: { name: string }[];
  status: ProductStatus;
  is_featured: boolean;
  is_wishlist?: boolean;
  view_count: number;
  sold_count: number;
  category_id: string;
  category?: ProductCategory;
  tax_category_id: string | null;
  tax_category?: TaxCategory | null;
  brand_id: string | null;
  inventory?: InventoryItem;
  variants: ProductVariant[];
  reviews?: Review[];
  avg_rating: number;
  review_count: number;
  rating_1_count: number;
  rating_2_count: number;
  rating_3_count: number;
  rating_4_count: number;
  rating_5_count: number;
  discount?: ProductQuantityDiscount | null;
  created_at: string;
  updated_at: string;
}

export interface ProductPriceRange {
  min: number;
  max: number;
}

export interface ProductResponseMetadata {
  priceRange?: ProductPriceRange;
}

export interface PaginatedProductsResponse extends PaginatedResponse<
  Product,
  ResponseMetadata & ProductResponseMetadata
> {}

export type ProductFeedQueryParams = Omit<ProductQueryParams, 'page'> & {
  cursor?: string;
};

export interface ProductFeedResponse extends CursorPaginatedResponse<
  Product,
  ResponseMetadata & ProductResponseMetadata
> {}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: ProductStatus;
  category_name?: string;
  category_id?: string;
  tag_name?: string;
  brand_name?: string;
  brand_id?: string | null;
  has_brand?: boolean;
  on_sale?: boolean;
  is_featured?: boolean;
  in_stock_only?: boolean;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  min_base_price?: number;
  max_base_price?: number;
  startDate?: string;
  endDate?: string;
  ids?: string;
  include_descendants?: boolean;
}

export type CreateProductPayload = {
  name: string;
  category_id: string;
  tax_category_id: string;
  brand_id?: string | null;
  base_price: number;
  status?: ProductStatus;
  is_featured?: boolean;
  sku?: string;
  barcode?: string;
  description?: string;
  short_desc?: string;
  sale_price?: number;
  wholesale_price?: number;
  cost_price?: number;
  images?: string[];
  weight?: number;
  is_physical?: boolean;
  length?: number;
  width?: number;
  height?: number;
  parcel_type?: string;
  is_liquid?: boolean;
  is_big_size?: boolean;
  is_flammable?: boolean;
  no_free_shipping?: boolean;
  tags?: string[];
  slug?: string;
  is_tracking?: boolean;
  min_quantity?: number;
  quantity?: number;
  variants?: Omit<CreateProductVariantPayload, 'product_id'>[];
};

export type UpdateProductPayload = Partial<CreateProductPayload>;

export interface ProductStats {
  view_count: number;
  sold_count: number;
  total_revenue: number;
  stock_level: number;
  avg_rating: number;
  total_reviews: number;
}

export interface GlobalProductStats {
  data: {
    total_products: number;
    active_products: number;
    low_stock_count: number;
    out_of_stock_count: number;
    total_inventory: number;
  };
}
