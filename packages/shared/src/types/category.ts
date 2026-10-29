import { type PaginatedResponse } from './common';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  banner_url?: string | null;
  thumbnail_url?: string | null;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  deleted_at: string | null;
  _count?: {
    products: number;
    children: number;
  };
  children?: Category[];
  child_ids?: string[];
}

export interface CategoryTree extends Category {
  children: CategoryTree[];
}

export interface PaginatedCategoriesResponse extends PaginatedResponse<Category> {}

export interface CategoryQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  parent_id?: string;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  image_url?: string | null;
  banner_url?: string | null;
  parent_id?: string | null;
  child_ids?: string[];
  sort_order?: number;
  is_active?: boolean;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export interface CategoryStats {
  data: {
    total: number;
    active: number;
    inactive: number;
  };
}
