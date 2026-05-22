import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { orderApi } from '../api/order.api';

export const useOrders = (
  params?: Record<string, unknown>,
  options?: {
    enabled?: boolean;
  },
) => {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: async () => {
      const response = await orderApi.getOrders(params);
      return response;
    },
    enabled: options?.enabled ?? true,
  });
};

export const useInfiniteOrders = (
  params?: Record<string, unknown>,
  options?: {
    enabled?: boolean;
  },
) => {
  return useInfiniteQuery({
    queryKey: ['infinite-orders', params],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await orderApi.getOrders({ ...params, page: pageParam, limit: 10 });
      return response;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.page < lastPage.pagination.totalPages) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    enabled: options?.enabled ?? true,
  });
};

export const useOrder = (id: string) => {
  return useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const response = await orderApi.getOrder(id);
      return response;
    },
    enabled: !!id,
  });
};

export const useOrderByCode = (code: string) => {
  return useQuery({
    queryKey: ['order-by-code', code],
    queryFn: async () => {
      const response = await orderApi.getOrderByCode(code);
      return response;
    },
    enabled: !!code,
  });
};
