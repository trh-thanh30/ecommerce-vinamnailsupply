import { http } from '@repo/shared';

export interface CreatePaymentIntentDto {
  selected_item_ids: string[];
  address_id?: string;
  coupon_code?: string;
  payment_method?: 'STRIPE' | 'CASH_ON_DELIVERY';
  note?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  order_id?: string;
}

// Backend returns: { success: true, data: { order, payment }, meta: {...} }
export interface PaymentIntentResponse {
  success: boolean;
  data: {
    order: {
      id: string;
      order_code: string;
    };
    payment: {
      client_secret: string | null;
      transaction_id: string;
      amount: string;
    };
  };
}

export interface CheckoutPreviewResponse {
  success: boolean;
  data: {
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    totalAmount: number;
    coupon_code: string | null;
    codAvailability: {
      available: boolean;
      reason: string | null;
      minOrderValue?: number | null;
      maxOrderValue?: number | null;
    };
    address?: {
      country?: string;
      city?: string;
    };
  };
}

export const paymentApi = {
  createPaymentIntent: (data: CreatePaymentIntentDto) =>
    http.post<PaymentIntentResponse>('/payment', data),

  previewCheckout: (data: CreatePaymentIntentDto) =>
    http.post<CheckoutPreviewResponse>('/payment/preview', data),
};
