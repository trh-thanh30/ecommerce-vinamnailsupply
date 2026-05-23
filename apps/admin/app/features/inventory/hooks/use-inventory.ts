import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  inventoryApi,
  inventoryKeys,
  type InventoryQueryParams,
  type InventoryStats,
  type PaginatedInventoryResponse,
  type UpdateStockPayload,
  type InventoryLog,
  type InventoryItem,
  type InventoryLogQueryParams,
  type PaginatedInventoryLogsResponse,
} from '../api/inventory.api';

export function useInventory(params?: InventoryQueryParams) {
  return useQuery<PaginatedInventoryResponse, ApiError>({
    queryKey: inventoryKeys.list(params),
    queryFn: () => inventoryApi.getAll(params),
  });
}

export function useInventoryItem(id: string) {
  return useQuery<InventoryItem, ApiError>({
    queryKey: inventoryKeys.detail(id),
    queryFn: () => inventoryApi.getOne(id),
    enabled: !!id,
  });
}

export function useInventoryStats() {
  return useQuery<InventoryStats, ApiError>({
    queryKey: inventoryKeys.stats(),
    queryFn: () => inventoryApi.getStats(),
  });
}

export function useUpdateStock() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, UpdateStockPayload>({
    mutationFn: (payload) => inventoryApi.updateStock(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useInventoryLogs(id: string) {
  return useQuery<InventoryLog[], ApiError>({
    queryKey: [...inventoryKeys.all, 'logs', id],
    queryFn: () => inventoryApi.getLogs(id),
    enabled: !!id,
  });
}

export function useAllInventoryLogs(params?: InventoryLogQueryParams) {
  return useQuery<PaginatedInventoryLogsResponse, ApiError>({
    queryKey: inventoryKeys.allLogs(params),
    queryFn: () => inventoryApi.getAllLogs(params),
  });
}
