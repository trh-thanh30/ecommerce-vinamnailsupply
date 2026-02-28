export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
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

export interface PaginatedCategoriesResponse {
  data: Category[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message: string;
  success: boolean;
}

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
  thumbnail_url?: string;
  parent_id?: string | null;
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
