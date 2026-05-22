import {
  http,
  type InventoryItem,
  type InventoryQueryParams,
  type InventoryStats,
  type PaginatedInventoryResponse,
  type InventoryLog,
  type InventoryAction,
  type InventoryLogQueryParams,
  type PaginatedInventoryLogsResponse,
} from '@repo/shared';

export type {
  InventoryItem,
  InventoryQueryParams,
  InventoryStats,
  PaginatedInventoryResponse,
  InventoryLog,
  InventoryAction,
  InventoryLogQueryParams,
  PaginatedInventoryLogsResponse,
};

export type UpdateStockPayload = {
  id: string;
  action: InventoryAction;
  quantity: number;
  note?: string;
  ref_id?: string;
};

export const inventoryKeys = {
  all: ['inventory'] as const,
  lists: () => [...inventoryKeys.all, 'list'] as const,
  list: (params?: InventoryQueryParams) => [...inventoryKeys.lists(), params] as const,
  stats: () => [...inventoryKeys.all, 'stats'] as const,
  details: () => [...inventoryKeys.all, 'detail'] as const,
  detail: (id: string) => [...inventoryKeys.details(), id] as const,
  allLogs: (params?: InventoryLogQueryParams) =>
    [...inventoryKeys.all, 'all-logs', params] as const,
};

export const inventoryApi = {
  getAll: async (params?: InventoryQueryParams): Promise<PaginatedInventoryResponse> => {
    const { data } = await http.get<PaginatedInventoryResponse>('/inventory', { params });
    return data;
  },

  getOne: async (id: string): Promise<InventoryItem> => {
    const { data } = await http.get<{ data: InventoryItem }>(`/inventory/${id}`);
    return data.data;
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

  getAllLogs: async (params?: InventoryLogQueryParams): Promise<PaginatedInventoryLogsResponse> => {
    const { data } = await http.get<PaginatedInventoryLogsResponse>('/inventory/logs', {
      params,
    });
    return data;
  },
};
