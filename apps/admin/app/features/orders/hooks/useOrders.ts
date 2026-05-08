import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderApi, orderKeys } from '../api/order.api';
import { type OrderQueryParams, type OrderStatus } from '@repo/shared';

/**
 * Hook to manage orders list with filters and pagination
 */
export const useOrders = (params?: OrderQueryParams) => {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => orderApi.getAll(params),
  });
};

/**
 * Hook to get a single order detail
 */
export const useOrderDetail = (order_code: string) => {
  return useQuery({
    queryKey: orderKeys.detail(order_code),
    queryFn: () => orderApi.getByOrderCode(order_code),
    enabled: !!order_code,
  });
};

/**
 * Hook to get order stats
 */
export const useOrderStats = () => {
  return useQuery({
    queryKey: orderKeys.stats(),
    queryFn: () => orderApi.getStats(),
  });
};

/**
 * Hook to update order status
 */
export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ order_code, status }: { order_code: string; status: OrderStatus }) =>
      orderApi.updateStatus(order_code, status),
    onSuccess: (_, { order_code }) => {
      // Invalidate both list and specific details context
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(order_code) });
    },
  });
};

export const useSendOrderConfirmationEmail = () => {
  return useMutation({
    mutationFn: (order_code: string) => orderApi.sendConfirmationEmail(order_code),
  });
};
