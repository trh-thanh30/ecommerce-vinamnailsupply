import { http, tokenStore } from '@repo/shared';

export type ProductImportIssue = {
  level: 'error' | 'warning';
  code: string;
  message: string;
  field?: string;
  row?: number;
};

export type ProductImportColumnMapping = Record<string, string | undefined>;

export type ProductImportVariantDraft = {
  key: string;
  row_number: number;
  name: string;
  sku?: string;
  barcode?: string;
  price?: number;
  wholesale_price?: number;
  cost_price?: number;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  image_url?: string;
  attributes: Record<string, string>;
  quantity?: number;
  min_quantity?: number;
  is_tracking?: boolean;
  is_active: boolean;
};

export type ProductImportProductDraft = {
  name: string;
  slug?: string;
  sku?: string;
  barcode?: string;
  brand_id?: string;
  brand_name?: string;
  category_id?: string;
  category_path?: string;
  description?: string;
  short_desc?: string;
  base_price?: number;
  sale_price?: number;
  wholesale_price?: number;
  cost_price?: number;
  quantity?: number;
  weight?: number;
  is_physical?: boolean;
  length?: number;
  width?: number;
  height?: number;
  parcel_type?: 'LETTER' | 'LARGE_LETTER' | 'SMALL_PARCEL';
  is_liquid?: boolean;
  is_big_size?: boolean;
  is_flammable?: boolean;
  no_free_shipping?: boolean;
  status?: 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ARCHIVED';
  is_featured?: boolean;
  is_tracking?: boolean;
  min_quantity?: number;
  warehouse_loc?: string;
  images: string[];
  tag_ids?: string[];
  tags: string[];
};

export type ProductImportDraftItem = {
  key: string;
  row_numbers: number[];
  selected: boolean;
  status: 'valid' | 'warning' | 'error';
  product: ProductImportProductDraft;
  variants: ProductImportVariantDraft[];
  errors: ProductImportIssue[];
  warnings: ProductImportIssue[];
};

export type ProductImportSession = {
  id: string;
  file_name: string;
  created_at: string;
  updated_at: string;
  status: 'queued' | 'processing' | 'ready' | 'committing' | 'cancelled' | 'failed' | 'committed';
  progress: number;
  error?: string;
  headers: string[];
  mapping: ProductImportColumnMapping;
  items: ProductImportDraftItem[];
  summary: {
    total_rows: number;
    total_products: number;
    selected_products: number;
    valid_products: number;
    warning_products: number;
    error_products: number;
  };
  commit_options?: ProductImportCommitPayload;
  commit_result?: ProductImportCommitResult;
};

export type ProductImportCommitPayload = {
  selected_item_keys: string[];
  mode: 'create_only' | 'upsert' | 'skip_existing';
  create_missing_brand: boolean;
  create_missing_category: boolean;
  replace_catalog?: boolean;
  default_tax_category_id?: string;
};

export type ProductImportCommitResult = {
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  archived: number;
  issues: ProductImportIssue[];
};

export type ProductImportUpdateItemPayload = {
  selected?: boolean;
  product?: Partial<ProductImportProductDraft>;
  variants?: ProductImportVariantDraft[];
};

export type ProductImportUpdateSelectionPayload = {
  selected: boolean;
  item_keys?: string[];
};

export const productImportKeys = {
  all: ['product-import'] as const,
  session: (id: string) => [...productImportKeys.all, id] as const,
};

export const productImportApi = {
  createSession: async (file: File): Promise<ProductImportSession> => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await http.post<{ data: ProductImportSession }>(
      '/product-import/sessions',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data;
  },

  getSession: async (id: string): Promise<ProductImportSession> => {
    const { data } = await http.get<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}`,
    );
    return data.data;
  },

  updateMapping: async (
    id: string,
    mapping: ProductImportColumnMapping,
  ): Promise<ProductImportSession> => {
    const { data } = await http.post<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}/mapping`,
      { mapping },
    );
    return data.data;
  },

  updateItem: async (
    id: string,
    itemKey: string,
    payload: ProductImportUpdateItemPayload,
  ): Promise<ProductImportSession> => {
    const { data } = await http.patch<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}/items/${itemKey}`,
      payload,
    );
    return data.data;
  },

  updateSelection: async (
    id: string,
    payload: ProductImportUpdateSelectionPayload,
  ): Promise<ProductImportSession> => {
    const { data } = await http.patch<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}/items-selection`,
      payload,
    );
    return data.data;
  },

  commit: async (
    id: string,
    payload: ProductImportCommitPayload,
  ): Promise<ProductImportSession> => {
    const { data } = await http.post<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}/commit`,
      payload,
    );
    return data.data;
  },

  cancel: async (id: string): Promise<ProductImportSession> => {
    const { data } = await http.post<{ data: ProductImportSession }>(
      `/product-import/sessions/${id}/cancel`,
    );
    return data.data;
  },

  cancelOnUnload: (id: string): void => {
    const token = tokenStore.get();
    const url = `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/product-import/sessions/${id}/cancel`;
    void fetch(url, {
      method: 'POST',
      keepalive: true,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Auth-Context': tokenStore.getAuthContext(),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: '{}',
    }).catch(() => undefined);
  },
};
