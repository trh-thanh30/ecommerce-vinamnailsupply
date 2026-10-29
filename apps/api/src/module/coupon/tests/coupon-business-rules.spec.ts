import { BadRequestException } from '@nestjs/common';
import {
  coupon_rule_type,
  coupon_type,
  discount_target,
  Prisma,
} from '@prisma/client';
import { CouponWithRelations } from '../repositories/coupon.repository';
import {
  buildQuantityTierData,
  calculateCouponDiscount,
  validateCouponConfig,
} from '../use-cases/coupon-business-rules';

function makeCoupon(
  overrides: Partial<CouponWithRelations> = {},
): CouponWithRelations {
  return {
    id: 'coupon-1',
    code: 'SUMMER2026',
    name: 'Summer Sale',
    type: coupon_type.PERCENTAGE,
    rule_type: coupon_rule_type.FLAT,
    target: discount_target.ALL,
    discount_value: new Prisma.Decimal(10),
    max_discount: null,
    min_order_value: null,
    usage_limit: null,
    usage_count: 0,
    per_user_limit: 1,
    is_active: true,
    start_at: null,
    end_at: null,
    allow_coupon_stacking: false,
    allow_loyalty_stacking: false,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
    products: [],
    categories: [],
    quantity_tiers: [],
    ...overrides,
  } as CouponWithRelations;
}

describe('coupon business rules', () => {
  describe('validateCouponConfig', () => {
    it('allows flat coupon config', () => {
      expect(() =>
        validateCouponConfig({
          code: 'SAVE10',
          name: 'Save 10',
          type: coupon_type.PERCENTAGE,
          discount_value: 10,
        }),
      ).not.toThrow();
    });

    it('requires quantity tier coupons to use percentage discounts', () => {
      expect(() =>
        validateCouponConfig({
          code: 'BULK',
          name: 'Bulk',
          type: coupon_type.FIXED,
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.PRODUCT,
          discount_value: 10,
          product_ids: ['product-1'],
          quantity_tiers: [{ min_quantity: 5, discount_value: 10 }],
        }),
      ).toThrow(BadRequestException);
    });

    it('requires quantity tier coupons to target products', () => {
      expect(() =>
        validateCouponConfig({
          code: 'BULK',
          name: 'Bulk',
          type: coupon_type.PERCENTAGE,
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.ALL,
          discount_value: 10,
          product_ids: ['product-1'],
          quantity_tiers: [{ min_quantity: 5, discount_value: 10 }],
        }),
      ).toThrow('Quantity tier coupons must target specific products');
    });

    it('requires at least one target product for quantity tier coupons', () => {
      expect(() =>
        validateCouponConfig({
          code: 'BULK',
          name: 'Bulk',
          type: coupon_type.PERCENTAGE,
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.PRODUCT,
          discount_value: 10,
          product_ids: [],
          quantity_tiers: [{ min_quantity: 5, discount_value: 10 }],
        }),
      ).toThrow('Quantity tier coupons require at least one target product');
    });

    it('requires at least one tier for quantity tier coupons', () => {
      expect(() =>
        validateCouponConfig({
          code: 'BULK',
          name: 'Bulk',
          type: coupon_type.PERCENTAGE,
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.PRODUCT,
          discount_value: 10,
          product_ids: ['product-1'],
          quantity_tiers: [],
        }),
      ).toThrow('Quantity tier coupons require at least one tier');
    });

    it('rejects duplicate exact quantities', () => {
      expect(() =>
        validateCouponConfig({
          code: 'BULK',
          name: 'Bulk',
          type: coupon_type.PERCENTAGE,
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.PRODUCT,
          discount_value: 10,
          product_ids: ['product-1'],
          quantity_tiers: [
            { min_quantity: 5, discount_value: 10 },
            { min_quantity: 5, discount_value: 15 },
          ],
        }),
      ).toThrow('Quantity tier min_quantity values must be unique');
    });
  });

  describe('buildQuantityTierData', () => {
    it('sorts tiers by exact quantity and converts decimals', () => {
      const tiers = buildQuantityTierData([
        { min_quantity: 10, discount_value: 10, max_discount: null },
        { min_quantity: 5, discount_value: 5, max_discount: 20 },
      ]);

      expect(tiers.map((tier) => tier.min_quantity)).toEqual([5, 10]);
      expect(tiers[0].discount_value).toBeInstanceOf(Prisma.Decimal);
      expect(tiers[0].max_discount?.toNumber()).toBe(20);
      expect(tiers[1].max_discount).toBeNull();
    });
  });

  describe('calculateCouponDiscount', () => {
    it('calculates percentage discount with max discount cap', () => {
      const discount = calculateCouponDiscount(
        makeCoupon({
          type: coupon_type.PERCENTAGE,
          discount_value: new Prisma.Decimal(20),
          max_discount: new Prisma.Decimal(15),
        }),
        100,
        0,
        1,
      );

      expect(discount).toBe(15);
    });

    it('calculates fixed discount and caps it by subtotal plus shipping', () => {
      const discount = calculateCouponDiscount(
        makeCoupon({
          type: coupon_type.FIXED,
          discount_value: new Prisma.Decimal(200),
        }),
        100,
        20,
        1,
      );

      expect(discount).toBe(120);
    });

    it('calculates free shipping discount', () => {
      const discount = calculateCouponDiscount(
        makeCoupon({
          type: coupon_type.FREE_SHIP,
          discount_value: new Prisma.Decimal(0),
        }),
        100,
        12,
        1,
      );

      expect(discount).toBe(12);
    });

    it('calculates exact quantity tier discount', () => {
      const discount = calculateCouponDiscount(
        makeCoupon({
          rule_type: coupon_rule_type.QUANTITY_TIER,
          type: coupon_type.PERCENTAGE,
          quantity_tiers: [
            {
              id: 'tier-1',
              coupon_id: 'coupon-1',
              min_quantity: 5,
              discount_value: new Prisma.Decimal(5),
              max_discount: null,
              created_at: new Date(),
              updated_at: new Date(),
            },
            {
              id: 'tier-2',
              coupon_id: 'coupon-1',
              min_quantity: 10,
              discount_value: new Prisma.Decimal(10),
              max_discount: new Prisma.Decimal(50),
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
        800,
        0,
        10,
      );

      expect(discount).toBe(50);
    });

    it('rejects quantity tier discount when quantity does not exactly match', () => {
      expect(() =>
        calculateCouponDiscount(
          makeCoupon({
            rule_type: coupon_rule_type.QUANTITY_TIER,
            type: coupon_type.PERCENTAGE,
            quantity_tiers: [
              {
                id: 'tier-1',
                coupon_id: 'coupon-1',
                min_quantity: 5,
                discount_value: new Prisma.Decimal(5),
                max_discount: null,
                created_at: new Date(),
                updated_at: new Date(),
              },
            ],
          }),
          100,
          0,
          6,
        ),
      ).toThrow('Coupon requires an exact eligible product quantity');
    });
  });
});
