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
  created_at: string;
  updated_at: string;
  customer?: {
    username: string;
    avatar?: string;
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

export interface CanReviewResponse {
  canReview: boolean;
  mode?: 'create' | 'edit';
  reason?: 'ALREADY_REVIEWED' | 'ORDER_NOT_DELIVERED' | 'NOT_PRODUCT_ITEM';
  review?: Review;
}
