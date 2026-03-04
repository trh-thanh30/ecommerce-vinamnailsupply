export interface InventoryItem {
  id: string;
  product_name: string | null;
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
    base_price: number;
    thumbnail_url: string | null;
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

export interface PaginatedInventoryResponse {
  data: InventoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  success: boolean;
  message: string;
}
