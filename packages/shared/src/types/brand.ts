export type BrandStatus = 'ACTIVE' | 'INACTIVE';

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  status: BrandStatus;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CreateBrandPayload {
  name: string;
  slug?: string;
  description?: string;
  logo_url?: string;
  status?: BrandStatus;
}

export interface UpdateBrandPayload extends Partial<CreateBrandPayload> {}

export interface BrandQueryParams {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort?: 'asc' | 'desc';
  q?: string;
  status?: BrandStatus;
  createdAt?: {
    gte?: string;
    lte?: string;
  };
}

export interface PaginatedBrandsResponse {
  data: Brand[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  success: boolean;
  message: string;
}

export interface BrandStats {
  data: {
    total: number;
    active: number;
    inactive: number;
  };
  success: boolean;
}
