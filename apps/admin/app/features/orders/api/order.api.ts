import {
  http,
  type Order,
  type OrderQueryParams,
  type OrderRefundQueryParams,
  type OrderRefund,
  type OrderRefundStats,
  type GlobalOrderStats,
  type AdminOrderEditDetail,
  type AdminOrderEditPreview,
  type OrderStatus,
  type OrderSource,
  type PaymentMethod,
  type PaymentStatus,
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
  edit: (order_code: string) => [...orderKeys.detail(order_code), 'edit'] as const,
  stats: () => [...orderKeys.all, 'stats'] as const,
  refunds: (order_code: string) => [...orderKeys.detail(order_code), 'refunds'] as const,
  refundLists: () => [...orderKeys.all, 'refund-list'] as const,
  refundList: (params?: OrderRefundQueryParams) => [...orderKeys.refundLists(), params] as const,
  refundStats: () => [...orderKeys.all, 'refund-stats'] as const,
  refundDetails: () => [...orderKeys.all, 'refund-detail'] as const,
  refundDetail: (refund_ref: string) => [...orderKeys.refundDetails(), refund_ref] as const,
  customerSuggestions: (query: string) =>
    [...orderKeys.all, 'customer-suggestions', query] as const,
  productSuggestions: (query: string, customerId?: string) =>
    [...orderKeys.all, 'product-suggestions', query, customerId] as const,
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

export interface UpdateInvoiceNumberPayload {
  invoice_number: string;
  reason?: string;
}

export type SendInvoiceEmailResult = Pick<Order, 'order_code' | 'invoice_number' | 'metadata'>;

export interface CreateAdminOrderPayload {
  fulfillment_method: 'SHIPPING' | 'PICKUP';
  invoice_number?: string;
  seller_name?: string | null;
  seller_phone?: string | null;
  created_at?: string;
  customer_id?: string | null;
  address_id?: string | null;
  save_address: boolean;
  receiver_name?: string | null;
  email: string;
  receiver_phone: string;
  shipping_address?: string | null;
  zip_code?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  payment_method?: Extract<PaymentMethod, 'STRIPE' | 'CASH_ON_DELIVERY'>;
  payment: {
    type: 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'STRIPE' | 'CASH_ON_DELIVERY' | 'MIXED';
    allocations?: Array<{
      method: Extract<PaymentMethod, 'CASH' | 'CARD' | 'BANK_TRANSFER'>;
      amount: number;
    }>;
  };
  discount_amount: number;
  shipping_fee: number;
  note?: string | null;
  items: Array<{
    product_id: string;
    variant_id?: string | null;
    quantity: number;
    unit_price: number;
    line_note?: string | null;
  }>;
}

export interface AdminOrderPaymentLink {
  order_code: string;
  checkout_session_id: string;
  payment_link_url: string | null;
  payment_link_expires_at: string | null;
  payment_link_generated_at: string | null;
  server_now: string;
  next_generate_at: string | null;
  can_regenerate: boolean;
  regenerate_available_in_seconds: number;
  generated_new_link: boolean;
}

export interface AdminOrderShippingQuotePayload {
  address_line1: string;
  city: string;
  postal_code: string;
  country: string;
  shipping_address?: string | null;
  items: Array<{
    product_id: string;
    variant_id?: string | null;
    quantity: number;
    unit_price: number;
  }>;
}

export interface AdminOrderShippingQuote {
  shipping_fee: number;
  currency: 'GBP';
  method: string;
  source: 'CALCULATED';
  breakdown: Array<{ label: string; amount: number }>;
  warnings: string[];
}

export interface ConfirmAdminOrderPayload {
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  transaction_id?: string | null;
  paid_at?: string | null;
  notify_customer?: boolean;
}

export interface UpdateOrderPaymentPayload {
  payment_status: PaymentStatus;
  payment_method?: PaymentMethod;
  transaction_id?: string | null;
  paid_at?: string | null;
}

export interface UpdateOrderCustomerInfoPayload {
  edit_reason?: string;
  receiver_name?: string | null;
  email?: string | null;
  receiver_phone?: string | null;
  shipping_address?: string | null;
  zip_code?: string | null;
  note?: string | null;
}

export interface UpdateAdminOrderItemPayload {
  order_item_id?: string;
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  unit_price: number;
  line_note?: string | null;
}

export interface UpdateAdminOrderPayload {
  expected_updated_at: string;
  edit_reason?: string;
  created_at?: string;
  payment_method?: Extract<PaymentMethod, 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'CASH_ON_DELIVERY'>;
  items?: UpdateAdminOrderItemPayload[];
  customer_id?: string | null;
  address_id?: string | null;
  receiver_name?: string | null;
  email?: string | null;
  receiver_phone?: string | null;
  shipping_address?: string | null;
  zip_code?: string | null;
  discount_amount?: number;
  shipping_fee?: number;
  note?: string | null;
}

export interface AdminOrderCustomerSuggestion {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  customer_tier: 'MEMBER' | 'WHOLESALE';
  is_offline: boolean;
  address_count: number;
  default_address_summary: string;
}

export interface AdminOrderProductSuggestion {
  product_id: string;
  variant_id: string | null;
  label: string;
  name: string;
  sku?: string | null;
  image_url?: string | null;
  attributes?: Record<string, unknown> | null;
  unit_price: number;
  normal_unit_price: number;
  wholesale_unit_price: number;
  wholesale_available: boolean;
  quantity_available: number;
  tax_category_id?: string | null;
  tax_category_code?: string | null;
  tax_category_name?: string | null;
  tax_rate: number;
  tax_label: string;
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

  createAdmin: async (payload: CreateAdminOrderPayload): Promise<Order> => {
    const { data } = await http.post<{ data: Order }>('/order/admin', payload);
    return data.data;
  },

  previewAdminProForma: async (payload: CreateAdminOrderPayload): Promise<Blob> => {
    const { data } = await http.post<Blob>('/order/admin/pro-forma.pdf', payload, {
      responseType: 'blob',
    });

    return data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' });
  },

  calculateAdminShipping: async (
    payload: AdminOrderShippingQuotePayload,
  ): Promise<AdminOrderShippingQuote> => {
    const { data } = await http.post<{ data: AdminOrderShippingQuote }>(
      '/order/admin/shipping-quote',
      payload,
    );
    return data.data;
  },

  confirmAdmin: async (orderCode: string, payload: ConfirmAdminOrderPayload): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(
      `/order/admin/${orderCode}/confirm`,
      payload,
    );
    return data.data;
  },

  suggestCustomers: async (query: string): Promise<AdminOrderCustomerSuggestion[]> => {
    const { data } = await http.get<{ data: AdminOrderCustomerSuggestion[] }>(
      '/order/admin/suggest/customers',
      { params: { q: query, limit: 8 } },
    );
    return data.data;
  },

  suggestProducts: async (
    query: string,
    customerId?: string,
  ): Promise<AdminOrderProductSuggestion[]> => {
    const { data } = await http.get<{ data: AdminOrderProductSuggestion[] }>(
      '/order/admin/suggest/products',
      { params: { q: query, customer_id: customerId, limit: 8 } },
    );
    return data.data;
  },

  /**
   * Get a single order by code for admin
   */
  getByOrderCode: async (order_code: string): Promise<Order> => {
    const { data } = await http.get<{ data: Order }>(`/order/admin/${order_code}`);
    return data.data;
  },

  getAdminOrderForEdit: async (order_code: string): Promise<AdminOrderEditDetail> => {
    const { data } = await http.get<{ data: AdminOrderEditDetail }>(
      `/order/admin/${encodeURIComponent(order_code)}/edit`,
    );
    return data.data;
  },

  previewAdminOrderEdit: async (
    order_code: string,
    payload: UpdateAdminOrderPayload,
  ): Promise<AdminOrderEditPreview> => {
    const { data } = await http.post<{ data: AdminOrderEditPreview }>(
      `/order/admin/${encodeURIComponent(order_code)}/edit-preview`,
      payload,
    );
    return data.data;
  },

  updateAdminOrder: async (
    order_code: string,
    payload: UpdateAdminOrderPayload,
  ): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(
      `/order/admin/${encodeURIComponent(order_code)}`,
      payload,
    );
    return data.data;
  },

  hardDelete: async (order_code: string): Promise<void> => {
    await http.delete(`/order/admin/${encodeURIComponent(order_code)}`);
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

  updatePayment: async (order_code: string, payload: UpdateOrderPaymentPayload): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(
      `/order/admin/${order_code}/payment`,
      payload,
    );
    return data.data;
  },

  createPaymentLink: async (order_code: string): Promise<AdminOrderPaymentLink> => {
    const { data } = await http.post<{ data: AdminOrderPaymentLink }>(
      `/order/admin/${order_code}/payment-link`,
    );
    return data.data;
  },

  updateCustomerInfo: async (
    order_code: string,
    payload: UpdateOrderCustomerInfoPayload,
  ): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(
      `/order/admin/${order_code}/customer-info`,
      payload,
    );
    return data.data;
  },

  updateInvoiceNumber: async (
    order_code: string,
    payload: UpdateInvoiceNumberPayload,
  ): Promise<Order> => {
    const { data } = await http.patch<{ data: Order }>(
      `/order/admin/${order_code}/invoice-number`,
      payload,
    );
    return data.data;
  },

  /**
   * Queue order confirmation email for customer/admin recipients
   */
  sendConfirmationEmail: async (order_code: string): Promise<void> => {
    await http.post(`/order/admin/${order_code}/send-confirmation-email`);
  },

  /**
   * Queue the issued invoice email after an explicit Admin/Staff action.
   */
  sendInvoiceEmail: async (order_code: string): Promise<SendInvoiceEmailResult> => {
    const { data } = await http.post<{ data: SendInvoiceEmailResult }>(
      `/order/admin/${order_code}/send-invoice-email`,
    );
    return data.data;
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

export type { OrderSource };
