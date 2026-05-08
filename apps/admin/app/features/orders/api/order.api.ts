import {
  http,
  type Order,
  type OrderQueryParams,
  type GlobalOrderStats,
  type OrderStatus,
  type PaginatedOrdersResponse,
} from '@repo/shared';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const orderKeys = {
  all: ['orders'] as const,
  lists: () => [...orderKeys.all, 'list'] as const,
  list: (params?: OrderQueryParams) => [...orderKeys.lists(), params] as const,
  details: () => [...orderKeys.all, 'detail'] as const,
  detail: (order_code: string) => [...orderKeys.details(), order_code] as const,
  stats: () => [...orderKeys.all, 'stats'] as const,
};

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

  /**
   * Get global order statistics
   */
  getStats: async (): Promise<GlobalOrderStats> => {
    const { data } = await http.get<{ data: GlobalOrderStats }>('/order/admin/stats');
    return data.data;
  },
};
