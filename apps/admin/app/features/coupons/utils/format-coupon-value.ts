import type { Coupon } from '@repo/shared';

export const formatCouponValue = (coupon: Coupon) => {
  const tiers = coupon.quantity_tiers ?? [];

  if (coupon.rule_type === 'QUANTITY_TIER' && tiers.length) {
    return [...tiers]
      .sort((a, b) => a.min_quantity - b.min_quantity)
      .map(({ min_quantity, discount_value }) => `${min_quantity} items -> ${discount_value}%`)
      .join('\n');
  }

  return coupon.type === 'PERCENTAGE' ? `${coupon.discount_value}%` : `$${coupon.discount_value}`;
};
