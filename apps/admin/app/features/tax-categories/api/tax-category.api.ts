import { http, type TaxCategory } from '@repo/shared';

export type CreateTaxCategoryPayload = {
  code: string;
  name: string;
  description?: string;
  rate: number;
  is_active?: boolean;
  is_default?: boolean;
};

export type UpdateTaxCategoryPayload = Partial<CreateTaxCategoryPayload>;

export type TaxProductionAudit = {
  active_default_tax_category_count: number;
  active_tax_category_count: number;
  active_products_missing_tax_category_count: number;
  orders_vat_enabled_with_zero_amount_count: number;
  order_items_positive_rate_with_zero_amount_count: number;
  ready: boolean;
};

export const taxCategoryKeys = {
  all: ['tax-categories'] as const,
  list: () => [...taxCategoryKeys.all, 'list'] as const,
  adminList: () => [...taxCategoryKeys.all, 'admin-list'] as const,
  audit: () => [...taxCategoryKeys.all, 'audit'] as const,
  details: () => [...taxCategoryKeys.all, 'detail'] as const,
  detail: (id: string) => [...taxCategoryKeys.details(), id] as const,
};

export const taxCategoryApi = {
  getAll: async (): Promise<TaxCategory[]> => {
    const { data } = await http.get<{ data: TaxCategory[] }>('/tax-categories');
    return data.data;
  },

  getAdminAll: async (): Promise<TaxCategory[]> => {
    const { data } = await http.get<{ data: TaxCategory[] }>('/tax-categories/admin');
    return data.data;
  },

  getProductionAudit: async (): Promise<TaxProductionAudit> => {
    const { data } = await http.get<{ data: TaxProductionAudit }>('/tax-categories/admin/audit');
    return data.data;
  },

  getById: async (id: string): Promise<TaxCategory> => {
    const { data } = await http.get<{ data: TaxCategory }>(`/tax-categories/${id}`);
    return data.data;
  },

  create: async (payload: CreateTaxCategoryPayload): Promise<TaxCategory> => {
    const { data } = await http.post<{ data: TaxCategory }>('/tax-categories', payload);
    return data.data;
  },

  update: async (id: string, payload: UpdateTaxCategoryPayload): Promise<TaxCategory> => {
    const { data } = await http.patch<{ data: TaxCategory }>(`/tax-categories/${id}`, payload);
    return data.data;
  },
};
