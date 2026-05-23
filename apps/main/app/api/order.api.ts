import { http, type ApiResponse, type Order, type PaginatedResponse } from '@repo/shared';

export const orderApi = {
  getOrders: async (params?: Record<string, unknown>): Promise<PaginatedResponse<Order>> => {
    const response = await http.get<PaginatedResponse<Order>>('/order', {
      params,
    });
    return response.data;
  },

  getOrder: async (id: string): Promise<Order> => {
    const response = await http.get<ApiResponse<Order>>(`/order/${id}`);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Order not found');
    }
    return response.data.data;
  },

  getOrderByCode: async (code: string): Promise<Order> => {
    const response = await http.get<ApiResponse<Order>>(`/order/code/${code}`);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Order not found');
    }
    return response.data.data;
  },
};
