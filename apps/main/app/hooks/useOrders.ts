import { useQuery } from '@tanstack/react-query';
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
