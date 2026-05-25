import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderApi, orderKeys } from '../api/order.api';
import { type OrderQueryParams, type OrderRefundQueryParams, type OrderStatus } from '@repo/shared';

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

export const useOrderRefunds = (order_code: string) => {
  return useQuery({
    queryKey: orderKeys.refunds(order_code),
    queryFn: () => orderApi.getRefunds(order_code),
    enabled: !!order_code,
  });
};

export const useOrderRefundList = (params?: OrderRefundQueryParams) => {
  return useQuery({
    queryKey: orderKeys.refundList(params),
    queryFn: () => orderApi.getAllRefunds(params),
  });
};

export const useOrderRefundDetail = (refund_ref: string) => {
  return useQuery({
    queryKey: orderKeys.refundDetail(refund_ref),
    queryFn: () => orderApi.getRefundByRef(refund_ref),
    enabled: !!refund_ref,
  });
};

export const useFullRefundOutOfStock = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      order_code,
      reason,
      notify_customer = true,
      return_to_inventory = false,
    }: {
      order_code: string;
      reason: string;
      notify_customer?: boolean;
      return_to_inventory?: boolean;
    }) =>
      orderApi.fullRefundOutOfStock(order_code, { reason, notify_customer, return_to_inventory }),
    onSuccess: (_, { order_code }) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.refunds(order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundLists() });
    },
  });
};

export const usePartialRefundOutOfStock = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      order_code,
      reason,
      items,
      notify_customer = true,
    }: {
      order_code: string;
      reason: string;
      items: Array<{
        order_item_id: string;
        quantity: number;
        return_to_inventory?: boolean;
        restock_quantity?: number;
      }>;
      notify_customer?: boolean;
    }) => orderApi.partialRefundOutOfStock(order_code, { reason, items, notify_customer }),
    onSuccess: (_, { order_code }) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.refunds(order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundLists() });
    },
  });
};

export const useConfirmManualRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (refund_id: string) => orderApi.confirmManualRefund(refund_id),
    onSuccess: (_, refund_id) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundLists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundDetail(refund_id) });
    },
  });
};

export const useRetryStripeRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (refund_ref: string) => orderApi.retryStripeRefund(refund_ref),
    onSuccess: (_, refund_ref) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundLists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundDetail(refund_ref) });
    },
  });
};
