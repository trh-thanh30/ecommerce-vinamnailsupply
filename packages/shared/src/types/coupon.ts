export type CouponType = 'PERCENTAGE' | 'FIXED' | 'FREE_SHIP';
export type DiscountTarget = 'ALL' | 'PRODUCT' | 'CATEGORY';
export type CouponRuleType = 'FLAT' | 'QUANTITY_TIER';

export interface CouponQuantityTier {
  id?: string;
  min_quantity: number;
  discount_value: number;
  max_discount: number | null;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  type: CouponType;
  rule_type?: CouponRuleType;
  target: DiscountTarget;
  discount_value: number;
  max_discount: number | null;
  min_order_value: number | null;
  usage_limit: number | null;
  usage_count: number;
  per_user_limit: number;
  is_active: boolean;
  start_at: string | null;
  end_at: string | null;
  allow_coupon_stacking?: boolean;
  allow_loyalty_stacking?: boolean;
  created_at: string;
  updated_at: string;
  products?: { id: string; name: string }[];
  categories?: { id: string; name: string }[];
  quantity_tiers?: CouponQuantityTier[];
}

export interface CreateCouponPayload {
  code: string;
  name: string;
  type: CouponType;
  rule_type?: CouponRuleType;
  target?: DiscountTarget;
  discount_value: number;
  max_discount?: number;
  min_order_value?: number;
  usage_limit?: number;
  per_user_limit?: number;
  is_active?: boolean;
  start_at?: string | null;
  end_at?: string | null;
  allow_coupon_stacking?: boolean;
  allow_loyalty_stacking?: boolean;
  product_ids?: string[];
  category_ids?: string[];
  quantity_tiers?: Omit<CouponQuantityTier, 'id'>[];
}

export interface UpdateCouponPayload extends Partial<CreateCouponPayload> {}

export interface CouponQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
}

export interface PaginatedCouponsResponse {
  data: Coupon[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
