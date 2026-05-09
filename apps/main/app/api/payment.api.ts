import { http } from '@repo/shared';

export interface CreatePaymentIntentDto {
  selected_item_ids: string[];
  address_id?: string;
  coupon_code?: string;
  loyalty_points?: number;
  payment_method?: 'STRIPE' | 'CASH_ON_DELIVERY';
  note?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  receiver_name?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  order_id?: string;
  company?: string;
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
    loyaltyRedemption: {
      requested_points: number;
      usable_points: number;
      effective_points: number;
      discount_amount: number;
      max_discount_amount: number;
      redemption_mode: string;
    } | null;
  };
}

export const paymentApi = {
  createPaymentIntent: (data: CreatePaymentIntentDto) =>
    http.post<PaymentIntentResponse>('/payment', data),

  previewCheckout: (data: CreatePaymentIntentDto) =>
    http.post<CheckoutPreviewResponse>('/payment/preview', data),
};
