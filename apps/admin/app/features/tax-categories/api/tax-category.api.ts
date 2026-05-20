import { http, type TaxCategory } from '@repo/shared';

export type CreateTaxCategoryPayload = {
  code: string;
  name: string;
  description?: string;
  rate: number;
  is_active?: boolean;
  is_default?: boolean;
};

export const taxCategoryKeys = {
  all: ['tax-categories'] as const,
  list: () => [...taxCategoryKeys.all, 'list'] as const,
};

export const taxCategoryApi = {
  getAll: async (): Promise<TaxCategory[]> => {
    const { data } = await http.get<{ data: TaxCategory[] }>('/tax-categories');
    return data.data;
  },

  create: async (payload: CreateTaxCategoryPayload): Promise<TaxCategory> => {
    const { data } = await http.post<{ data: TaxCategory }>('/tax-categories', payload);
    return data.data;
  },
};
