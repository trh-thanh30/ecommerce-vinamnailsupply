import { http } from '@repo/shared';

export type CatalogSearchItemType =
  | 'product'
  | 'category'
  | 'brand'
  | 'customer'
  | 'order'
  | 'coupon';

export interface CatalogSearchItem {
  id: string;
  type: CatalogSearchItemType;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  href: string;
}

export interface CatalogSearchSection {
  key: CatalogSearchItemType;
  label: string;
  items: CatalogSearchItem[];
}

export interface CatalogSearchResponse {
  query: string;
  sections: CatalogSearchSection[];
  total: number;
}

export const catalogApi = {
  search: async (q: string): Promise<CatalogSearchResponse> => {
    const { data } = await http.get<{ data: CatalogSearchResponse }>('/catalog/search', {
      params: { q, limit: 5 },
    });

    return data.data;
  },
};
