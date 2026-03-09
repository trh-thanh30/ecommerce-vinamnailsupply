import {
  http,
  type InventoryItem,
  type InventoryQueryParams,
  type InventoryStats,
  type PaginatedInventoryResponse,
  type InventoryLog,
} from '@repo/shared';

export type {
  InventoryItem,
  InventoryQueryParams,
  InventoryStats,
  PaginatedInventoryResponse,
  InventoryLog,
};

export type UpdateStockPayload = {
  id: string;
  action: 'IMPORT' | 'EXPORT' | 'ADJUST' | 'DAMAGE' | 'RETURN';
  quantity: number;
  note?: string;
  ref_id?: string;
};

export const inventoryKeys = {
  all: ['inventory'] as const,
  lists: () => [...inventoryKeys.all, 'list'] as const,
  list: (params?: InventoryQueryParams) => [...inventoryKeys.lists(), params] as const,
  stats: () => [...inventoryKeys.all, 'stats'] as const,
};

export const inventoryApi = {
  getAll: async (params?: InventoryQueryParams): Promise<PaginatedInventoryResponse> => {
    const { data } = await http.get<PaginatedInventoryResponse>('/inventory', { params });
    return data;
  },

  updateStock: async ({ id, ...payload }: UpdateStockPayload): Promise<void> => {
    await http.post(`/inventory/${id}/update`, payload);
  },

  getStats: async (): Promise<InventoryStats> => {
    const { data } = await http.get<{ data: { data: InventoryStats } }>('/inventory/stats');
    return data.data.data;
  },

  getLogs: async (id: string): Promise<InventoryLog[]> => {
    const { data } = await http.get<{ data: InventoryLog[] }>(`/inventory/${id}/logs`);
    return data.data;
  },
};
