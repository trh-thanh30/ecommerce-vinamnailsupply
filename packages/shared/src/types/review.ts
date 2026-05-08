import { Asset } from './asset';

export interface Review {
  id: string;
  customer_id: string;
  product_id: string;
  order_item_id: string;
  rating: number;
  title?: string;
  content: string;
  images: string[];
  is_verified: boolean;
  is_approved: boolean;
  has_pending_report_by_me?: boolean;
  is_mine?: boolean;
  edited_at?: string | null;
  created_at: string;
  updated_at: string;
  customer?: {
    id?: string;
    username: string;
    email?: string;
    phone?: string | null;
    avatar?: string;
  };
  product?: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
  };
  order_item?: {
    id: string;
    order_id: string;
    product_id?: string | null;
    name: string;
    quantity: number;
    order?: {
      id: string;
      order_code: string;
      status: string;
      created_at: string;
    };
  };
  review_images?: ReviewImage[];
}

export interface ReviewImage {
  id: string;
  asset_id: string;
  asset: Asset;
}

export interface ReviewStats {
  avg_rating: number;
  review_count: number;
  rating_1_count: number;
  rating_2_count: number;
  rating_3_count: number;
  rating_4_count: number;
  rating_5_count: number;
}

export interface CreateReviewDto {
  product_id: string;
  order_item_id: string;
  rating: number;
  title?: string;
  content?: string;
  images?: string[];
}

export interface UpdateReviewDto {
  order_item_id?: string;
  rating?: number;
  title?: string;
  content?: string;
  images?: string[];
}

export interface ReviewQueryParams {
  page?: number;
  limit?: number;
  rating?: number;
  sort_by?: 'created_at' | 'rating';
  sort?: 'asc' | 'desc';
}

export interface AdminReviewQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  rating?: number;
  is_approved?: boolean;
  is_verified?: boolean;
  product_id?: string;
  customer_id?: string;
  sort_by?: 'created_at' | 'updated_at' | 'rating';
  sort?: 'asc' | 'desc';
}

export interface AdminReviewListPayload {
  items: Review[];
  meta: {
    total: number;
    page: number;
    limit: number;
    last_page: number;
  };
}

export interface PaginatedAdminReviewsResponse {
  success: boolean;
  data: AdminReviewListPayload;
  meta: {
    timestamp: string;
    version: string;
    requestId?: string;
  };
}

export interface CanReviewResponse {
  canReview: boolean;
  mode?: 'create' | 'edit';
  reason?: 'ALREADY_REVIEWED' | 'ORDER_NOT_DELIVERED' | 'NOT_PRODUCT_ITEM';
  review?: Review;
}
