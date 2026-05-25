import {
  http,
  type Order,
  type OrderQueryParams,
  type OrderRefundQueryParams,
  type OrderRefund,
  type OrderRefundStats,
  type GlobalOrderStats,
  type OrderStatus,
  type PaginatedOrdersResponse,
  type PaginatedOrderRefundsResponse,
} from '@repo/shared';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const orderKeys = {
  all: ['orders'] as const,
  lists: () => [...orderKeys.all, 'list'] as const,
  list: (params?: OrderQueryParams) => [...orderKeys.lists(), params] as const,
  details: () => [...orderKeys.all, 'detail'] as const,
  detail: (order_code: string) => [...orderKeys.details(), order_code] as const,
  stats: () => [...orderKeys.all, 'stats'] as const,
  refunds: (order_code: string) => [...orderKeys.detail(order_code), 'refunds'] as const,
  refundLists: () => [...orderKeys.all, 'refund-list'] as const,
  refundList: (params?: OrderRefundQueryParams) => [...orderKeys.refundLists(), params] as const,
  refundStats: () => [...orderKeys.all, 'refund-stats'] as const,
  refundDetails: () => [...orderKeys.all, 'refund-detail'] as const,
  refundDetail: (refund_ref: string) => [...orderKeys.refundDetails(), refund_ref] as const,
};

export interface FullRefundPayload {
  reason: string;
  notify_customer?: boolean;
  return_to_inventory?: boolean;
}

export interface PartialRefundPayload extends FullRefundPayload {
  items: Array<{
    order_item_id: string;
    quantity: number;
    return_to_inventory?: boolean;
    restock_quantity?: number;
  }>;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const orderApi = {
  /**
   * Get paginated list of orders for admin
   */
  getAll: async (params?: OrderQueryParams): Promise<PaginatedOrdersResponse> => {
    const { data } = await http.get<PaginatedOrdersResponse>('/order/admin', { params });
    return data;
  },

  /**
   * Get a single order by code for admin
   */
  getByOrderCode: async (order_code: string): Promise<Order> => {
    const { data } = await http.get<{ data: Order }>(`/order/admin/${order_code}`);
    return data.data;
  },

  /**
   * Update order status
   */
  updateStatus: async (order_code: string, status: OrderStatus): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(`/order/admin/${order_code}/status`, {
      status,
    });
    return data.data;
  },

  /**
   * Queue order confirmation email for customer/admin recipients
   */
  sendConfirmationEmail: async (order_code: string): Promise<void> => {
    await http.post(`/order/admin/${order_code}/send-confirmation-email`);
  },

  fullRefundOutOfStock: async (order_code: string, payload: FullRefundPayload): Promise<void> => {
    await http.post(`/order/admin/${order_code}/refund`, payload);
  },

  partialRefundOutOfStock: async (
    order_code: string,
    payload: PartialRefundPayload,
  ): Promise<void> => {
    await http.post(`/order/admin/${order_code}/partial-refund`, payload);
  },

  getRefunds: async (order_code: string): Promise<OrderRefund[]> => {
    const { data } = await http.get<{ data: OrderRefund[] }>(`/order/admin/${order_code}/refunds`);
    return data.data;
  },

  getAllRefunds: async (
    params?: OrderRefundQueryParams,
  ): Promise<PaginatedOrderRefundsResponse> => {
    const { data } = await http.get<PaginatedOrderRefundsResponse>('/order/admin/refunds', {
      params,
    });
    return data;
  },

  getRefundByRef: async (refund_ref: string): Promise<OrderRefund> => {
    const { data } = await http.get<{ data: OrderRefund }>(`/order/admin/refunds/${refund_ref}`);
    return data.data;
  },

  getRefundStats: async (): Promise<OrderRefundStats> => {
    const { data } = await http.get<{ data: OrderRefundStats }>('/order/admin/refunds/stats');
    return data.data;
  },

  confirmManualRefund: async (refund_id: string): Promise<void> => {
    await http.patch(`/order/admin/refunds/${refund_id}/confirm`);
  },

  retryStripeRefund: async (refund_ref: string): Promise<void> => {
    await http.patch(`/order/admin/refunds/${refund_ref}/retry-stripe`);
  },

  /**
   * Get global order statistics
   */
  getStats: async (): Promise<GlobalOrderStats> => {
    const { data } = await http.get<{ data: GlobalOrderStats }>('/order/admin/stats');
    return data.data;
  },
};
