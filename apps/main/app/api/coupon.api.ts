import { http } from '@repo/shared';

export interface ValidateCouponPayload {
  code: string;
  subtotal: number;
  items: {
    product_id: string;
    category_id: string;
    total_price: number;
    quantity?: number;
  }[];
}

export const couponApi = {
  validate: (data: ValidateCouponPayload) => http.post('/coupons/validate', data),
};
