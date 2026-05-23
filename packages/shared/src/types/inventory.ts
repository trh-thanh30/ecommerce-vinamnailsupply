import { type PaginatedResponse } from './common';

export type InventoryAction = 'IMPORT' | 'EXPORT' | 'ADJUST' | 'RETURN' | 'DAMAGE';

export interface InventoryItem {
  id: string;
  product_name: string | null;
  variant_name: string | null;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  reserved: number;
  min_quantity: number;
  is_tracking: boolean;
  updated_at: string | Date;
  // joined product info
  product?: {
    id: string;
    name: string;
    sku: string | null;
    status: string;
    slug: string;
    base_price: number;
    images: string[];
    category?: { name: string } | null;
    brand?: { name: string } | null;
  } | null;
}

export interface InventoryStats {
  total_items: number;
  tracked_items: number;
  low_stock_items: number;
  out_of_stock_items: number;
  total_quantity: number;
}

export interface InventoryQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  is_tracking?: boolean;
  low_stock?: boolean;
}

export interface PaginatedInventoryResponse extends PaginatedResponse<InventoryItem> {}

export interface InventoryLog {
  id: string;
  inventory_id: string;
  action: InventoryAction;
  quantity: number;
  before_qty: number;
  after_qty: number;
  note: string | null;
  ref_id: string | null;
  created_by: string | null;
  created_at: string | Date;
  inventory?: {
    product_name: string | null;
    variant_name: string | null;
  };
}

export interface InventoryLogQueryParams {
  page?: number;
  limit?: number;
  action?: InventoryAction;
  q?: string;
}

export interface PaginatedInventoryLogsResponse extends PaginatedResponse<InventoryLog> {}
