import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  orderApi,
  orderKeys,
  type AdminOrderShippingQuotePayload,
  type AdminOrderPaymentLink,
  type ConfirmAdminOrderPayload,
  type CreateAdminOrderPayload,
  type UpdateOrderCustomerInfoPayload,
  type UpdateOrderPaymentPayload,
  type UpdateInvoiceNumberPayload,
  type UpdateAdminOrderPayload,
} from '../api/order.api';
import {
  shouldPollInvoiceEmail,
  type Order,
  type OrderQueryParams,
  type OrderRefundQueryParams,
  type OrderStatus,
} from '@repo/shared';
import { useRef } from 'react';

const REFUND_POLL_INTERVAL_MS = 5000;
const REFUND_POLL_TIMEOUT_MS = 2 * 60 * 1000;
const ACTIVE_REFUND_STATUSES = new Set(['PENDING', 'PROCESSING']);

const isActiveRefundStatus = (status?: string | null) =>
  Boolean(status && ACTIVE_REFUND_STATUSES.has(status));

const isRefundPollingTimedOut = (startedAt: number | null) =>
  startedAt !== null && Date.now() - startedAt >= REFUND_POLL_TIMEOUT_MS;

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
    refetchInterval: (query) =>
      shouldPollInvoiceEmail(query.state.data?.metadata?.invoiceEmail) ? 3000 : false,
  });
};

export const useHardDeleteAdminOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderCode: string) => orderApi.hardDelete(orderCode),
    onSuccess: (_result, orderCode) => {
      queryClient.removeQueries({ queryKey: orderKeys.detail(orderCode) });
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.stats() });
    },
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

export const useCreateAdminOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAdminOrderPayload) => orderApi.createAdmin(payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.stats() });
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
    },
  });
};

export const useAdminOrderForEdit = (orderCode: string) => {
  return useQuery({
    queryKey: orderKeys.edit(orderCode),
    queryFn: () => orderApi.getAdminOrderForEdit(orderCode),
    enabled: Boolean(orderCode),
  });
};

export const usePreviewAdminOrderEdit = (orderCode: string) => {
  return useMutation({
    mutationFn: (payload: UpdateAdminOrderPayload) =>
      orderApi.previewAdminOrderEdit(orderCode, payload),
  });
};

export const useUpdateAdminOrder = (orderCode: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateAdminOrderPayload) => orderApi.updateAdminOrder(orderCode, payload),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
      queryClient.removeQueries({ queryKey: orderKeys.edit(order.order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.stats() });
    },
  });
};

export const usePreviewAdminOrderProForma = () => {
  return useMutation({
    mutationFn: ({
      payload,
      format,
    }: {
      payload: CreateAdminOrderPayload;
      format?: 'A4' | 'THERMAL_80';
    }) => orderApi.previewAdminProForma(payload, format),
  });
};

export const useCreateAdminOrderPaymentLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderCode: string) => orderApi.createPaymentLink(orderCode),
    onSuccess: (paymentLink: AdminOrderPaymentLink) => {
      queryClient.setQueryData<Order | undefined>(
        orderKeys.detail(paymentLink.order_code),
        (order) => {
          if (!order?.payments?.length) return order;

          let updated = false;
          const payments = order.payments.map((payment) => {
            if (updated || payment.status === 'DUPLICATE') {
              return payment;
            }

            updated = true;

            return {
              ...payment,
              checkout_session_id: paymentLink.checkout_session_id,
              payment_link_url: paymentLink.payment_link_url,
              payment_link_expires_at: paymentLink.payment_link_expires_at,
              payment_link_generated_at: paymentLink.payment_link_generated_at,
              payment_link_next_generate_at: paymentLink.next_generate_at,
              payment_link_server_now: paymentLink.server_now,
              payment_link_server_received_at: new Date().toISOString(),
            };
          });

          return {
            ...order,
            payments,
          };
        },
      );
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(paymentLink.order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
};

export const useConfirmAdminOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderCode,
      payload,
    }: {
      orderCode: string;
      payload: ConfirmAdminOrderPayload;
    }) => orderApi.confirmAdmin(orderCode, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.stats() });
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
    },
  });
};

export const useCalculateAdminOrderShipping = () => {
  return useMutation({
    mutationFn: (payload: AdminOrderShippingQuotePayload) =>
      orderApi.calculateAdminShipping(payload),
  });
};

export function useAdminOrderCustomerSuggestions(query: string) {
  const normalizedQuery = query.trim();

  return useQuery({
    queryKey: orderKeys.customerSuggestions(normalizedQuery),
    queryFn: () => orderApi.suggestCustomers(normalizedQuery),
    enabled: normalizedQuery.length >= 1,
    staleTime: 30 * 1000,
  });
}

export function useAdminOrderProductSuggestions(query: string, customerId?: string) {
  const normalizedQuery = query.trim();

  return useQuery({
    queryKey: orderKeys.productSuggestions(normalizedQuery, customerId),
    queryFn: () => orderApi.suggestProducts(normalizedQuery, customerId),
    enabled: normalizedQuery.length >= 1,
    staleTime: 30 * 1000,
  });
}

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

export const useUpdateOrderPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      order_code,
      payload,
    }: {
      order_code: string;
      payload: UpdateOrderPaymentPayload;
    }) => orderApi.updatePayment(order_code, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.stats() });
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
    },
  });
};

export const useUpdateOrderCustomerInfo = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      order_code,
      payload,
    }: {
      order_code: string;
      payload: UpdateOrderCustomerInfoPayload;
    }) => orderApi.updateCustomerInfo(order_code, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
    },
  });
};

export const useUpdateInvoiceNumber = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      order_code,
      payload,
    }: {
      order_code: string;
      payload: UpdateInvoiceNumberPayload;
    }) => orderApi.updateInvoiceNumber(order_code, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.setQueryData(orderKeys.detail(order.order_code), order);
    },
  });
};

export const useSendOrderConfirmationEmail = () => {
  return useMutation({
    mutationFn: (order_code: string) => orderApi.sendConfirmationEmail(order_code),
  });
};

export const useSendOrderInvoiceEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (order_code: string) => orderApi.sendInvoiceEmail(order_code),
    onSuccess: (result) => {
      queryClient.setQueryData<Order | undefined>(orderKeys.detail(result.order_code), (order) =>
        order
          ? {
              ...order,
              invoice_number: result.invoice_number,
              metadata: result.metadata,
            }
          : order,
      );
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(result.order_code) });
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
    onSettled: (_result, _error, orderCode) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderCode) });
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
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
  const pollingStartedAtRef = useRef<number | null>(null);

  return useQuery({
    queryKey: orderKeys.refundList(params),
    queryFn: () => orderApi.getAllRefunds(params),
    refetchInterval: (query) => {
      const hasActiveRefund = query.state.data?.data?.some((refund) =>
        isActiveRefundStatus(refund.status),
      );

      if (!hasActiveRefund) {
        pollingStartedAtRef.current = null;
        return false;
      }

      pollingStartedAtRef.current ??= Date.now();

      if (isRefundPollingTimedOut(pollingStartedAtRef.current)) {
        return false;
      }

      return REFUND_POLL_INTERVAL_MS;
    },
  });
};

export const useOrderRefundStats = () => {
  return useQuery({
    queryKey: orderKeys.refundStats(),
    queryFn: () => orderApi.getRefundStats(),
  });
};

export const useOrderRefundDetail = (refund_ref: string) => {
  const pollingStartedAtRef = useRef<number | null>(null);

  return useQuery({
    queryKey: orderKeys.refundDetail(refund_ref),
    queryFn: () => orderApi.getRefundByRef(refund_ref),
    enabled: !!refund_ref,
    refetchInterval: (query) => {
      if (!isActiveRefundStatus(query.state.data?.status)) {
        pollingStartedAtRef.current = null;
        return false;
      }

      pollingStartedAtRef.current ??= Date.now();

      if (isRefundPollingTimedOut(pollingStartedAtRef.current)) {
        return false;
      }

      return REFUND_POLL_INTERVAL_MS;
    },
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
      queryClient.invalidateQueries({ queryKey: orderKeys.refundStats() });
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
      queryClient.invalidateQueries({ queryKey: orderKeys.refundStats() });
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
      queryClient.invalidateQueries({ queryKey: orderKeys.refundStats() });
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
      queryClient.invalidateQueries({ queryKey: orderKeys.refundStats() });
      queryClient.invalidateQueries({ queryKey: orderKeys.refundDetail(refund_ref) });
    },
  });
};
