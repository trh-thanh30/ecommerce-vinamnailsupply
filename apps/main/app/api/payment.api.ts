import { http } from '@repo/shared';
import type { OutOfStockAction } from '@repo/shared';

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
  shipping_service_id?: string;
  out_of_stock_action?: OutOfStockAction;
}

export interface CheckoutShippingOption {
  carrier: { id: string; code: string; name: string };
  service: { id: string; code: string; name: string; description?: string | null };
  total_price: number;
  parcel_rates: Array<{
    parcel_type: string;
    chargeable_weight: number;
    price: number;
  }>;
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
    bulkDiscountAmount: number;
    shippingFee: number;
    vatAmount: number;
    totalAmount: number;
    coupon_code: string | null;
    shippingOptions: CheckoutShippingOption[];
    selectedShippingServiceId: string | null;
    codAvailable: boolean;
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
