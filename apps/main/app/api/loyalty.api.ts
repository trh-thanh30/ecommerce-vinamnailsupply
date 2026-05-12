import { http } from '@repo/shared';

export interface LoyaltySetting {
  is_enabled: boolean;
  money_per_point: number | string;
  point_value: number | string;
  award_after_payment: boolean;
  expiration_mode: 'NEVER' | 'AFTER_DAYS' | 'END_OF_YEAR';
  expiration_days: number;
  redemption_mode: 'ORDER_DISCOUNT' | 'PRODUCT_SUBTOTAL';
  min_points_to_redeem: number;
  max_redeem_percent: number;
  allow_coupon_stacking: boolean;
}

export interface CustomerLoyaltyResponse {
  success: boolean;
  data: {
    setting: LoyaltySetting;
    balance: number;
    is_enabled_for_customer: boolean;
  };
}

export const loyaltyApi = {
  getMyLoyalty: () => http.get<CustomerLoyaltyResponse>('/loyalty/me'),
};
