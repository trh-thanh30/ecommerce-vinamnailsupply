import { type ProductStatus } from '../constants';
import { type InventoryItem } from './inventory';
import { type CreateProductVariantPayload, type ProductVariant } from './variant';

export interface ProductCategory {
  name: string;
  slug: string;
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
  cost_price: number | null;
  thumbnail_url: string | null;
  images: string[];
  weight: number | null;
  tags: { name: string }[];
  status: ProductStatus;
  is_featured: boolean;
  view_count: number;
  category_id: string;
  category?: ProductCategory;
  brand_id: string | null;
  inventory?: InventoryItem;
  variants: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export interface PaginatedProductsResponse {
  data: Product[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message: string;
  success: boolean;
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: ProductStatus;
  category_id?: string;
  is_featured?: boolean;
  sort_by?: string;
  sort?: 'asc' | 'desc';
}

export type CreateProductPayload = {
  name: string;
  category_id: string;
  brand_id?: string;
  base_price: number;
  status?: ProductStatus;
  is_featured?: boolean;
  sku?: string;
  barcode?: string;
  description?: string;
  short_desc?: string;
  sale_price?: number;
  cost_price?: number;
  thumbnail_url?: string;
  images?: string[];
  weight?: number;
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
