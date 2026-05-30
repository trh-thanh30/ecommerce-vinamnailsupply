import {
  loyalty_expiration_mode,
  loyalty_redemption_mode,
} from '@prisma/client';
import {
  calculateEarnedPoints,
  calculatePointExpiry,
  calculateRedemptionPreview,
} from '../use-cases/loyalty-calculator';

function setting(overrides: Record<string, unknown> = {}) {
  return {
    is_enabled: true,
    money_per_point: 10,
    point_value: 0.5,
    max_redeem_percent: 50,
    redemption_mode: loyalty_redemption_mode.PRODUCT_SUBTOTAL,
    expiration_mode: loyalty_expiration_mode.NEVER,
    expiration_days: 30,
    ...overrides,
  } as any;
}

describe('loyalty calculator', () => {
  it('calculates earned points only when enabled with positive money-per-point', () => {
    expect(calculateEarnedPoints(99, setting())).toBe(9);
    expect(calculateEarnedPoints(99, setting({ is_enabled: false }))).toBe(0);
    expect(calculateEarnedPoints(99, setting({ money_per_point: 0 }))).toBe(0);
  });

  it('calculates point expiry by configured mode', () => {
    const now = new Date('2026-05-28T10:00:00.000Z');

    expect(calculatePointExpiry(setting(), now)).toBeNull();
    expect(
      calculatePointExpiry(
        setting({ expiration_mode: loyalty_expiration_mode.END_OF_YEAR }),
        now,
      )?.toISOString(),
    ).toBe('2026-12-31T23:59:59.999Z');
    expect(
      calculatePointExpiry(
        setting({
          expiration_mode: loyalty_expiration_mode.AFTER_DAYS,
          expiration_days: 10,
        }),
        now,
      )?.toISOString(),
    ).toBe('2026-06-07T10:00:00.000Z');
  });

  it('caps redemption preview by balance, max percent, and redemption base amount', () => {
    expect(
      calculateRedemptionPreview({
        setting: setting(),
        requestedPoints: 300,
        balance: 200,
        subtotal: 100,
        shippingFee: 20,
      }),
    ).toEqual({
      requested_points: 300,
      usable_points: 200,
      effective_points: 100,
      discount_amount: 50,
      max_discount_amount: 50,
      redemption_mode: loyalty_redemption_mode.PRODUCT_SUBTOTAL,
    });

    expect(
      calculateRedemptionPreview({
        setting: setting({
          redemption_mode: loyalty_redemption_mode.ORDER_TOTAL,
        }),
        requestedPoints: 300,
        balance: 300,
        subtotal: 100,
        shippingFee: 20,
      }).max_discount_amount,
    ).toBe(60);
  });
});
