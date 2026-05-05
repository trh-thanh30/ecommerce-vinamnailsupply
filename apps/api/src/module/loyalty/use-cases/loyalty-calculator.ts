import {
  LoyaltySetting,
  loyalty_expiration_mode,
  loyalty_redemption_mode,
} from '@prisma/client';

export function calculateEarnedPoints(amount: number, setting: LoyaltySetting) {
  if (!setting.is_enabled) return 0;

  const moneyPerPoint = Number(setting.money_per_point);
  if (moneyPerPoint <= 0) return 0;

  return Math.floor(amount / moneyPerPoint);
}

export function calculatePointExpiry(
  setting: LoyaltySetting,
  now = new Date(),
) {
  if (setting.expiration_mode === loyalty_expiration_mode.NEVER) return null;

  if (setting.expiration_mode === loyalty_expiration_mode.END_OF_YEAR) {
    return new Date(Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59, 999));
  }

  const expiresAt = new Date(now);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + setting.expiration_days);
  return expiresAt;
}

export function calculateRedemptionPreview(params: {
  setting: LoyaltySetting;
  requestedPoints: number;
  balance: number;
  subtotal: number;
  shippingFee?: number;
}) {
  const {
    setting,
    requestedPoints,
    balance,
    subtotal,
    shippingFee = 0,
  } = params;
  const pointValue = Number(setting.point_value);
  const baseAmount =
    setting.redemption_mode === loyalty_redemption_mode.PRODUCT_SUBTOTAL
      ? subtotal
      : subtotal + shippingFee;
  const maxDiscount = baseAmount * (setting.max_redeem_percent / 100);
  const usablePoints = Math.min(requestedPoints, balance);
  const requestedDiscount = usablePoints * pointValue;
  const discountAmount = Math.min(requestedDiscount, maxDiscount, baseAmount);
  const effectivePoints =
    pointValue > 0 ? Math.floor(discountAmount / pointValue) : 0;

  return {
    requested_points: requestedPoints,
    usable_points: usablePoints,
    effective_points: effectivePoints,
    discount_amount: Number(discountAmount.toFixed(2)),
    max_discount_amount: Number(maxDiscount.toFixed(2)),
    redemption_mode: setting.redemption_mode,
  };
}
