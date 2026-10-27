import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  coupon_rule_type,
  coupon_type,
  discount_target,
  Prisma,
} from '@prisma/client';
import { CouponRepository } from '../repositories/coupon.repository';
import { ValidateCouponUseCase } from '../use-cases/validate-coupon.use-case';

type MockCoupon = Awaited<ReturnType<CouponRepository['findByCode']>>;

function makeCoupon(
  overrides: Partial<NonNullable<MockCoupon>> = {},
): MockCoupon {
  return {
    id: 'coupon-1',
    code: 'SAVE10',
    name: 'Save 10',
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
  } as NonNullable<MockCoupon>;
}

function makeRepository(coupon: MockCoupon, customerUsageCount = 0) {
  return {
    client: jest.fn().mockReturnValue('client'),
    findByCode: jest.fn().mockResolvedValue(coupon),
    countCustomerUsage: jest.fn().mockResolvedValue(customerUsageCount),
  } as unknown as CouponRepository;
}

describe('ValidateCouponUseCase', () => {
  const customerId = 'customer-1';
  const items = [
    {
      product_id: 'product-1',
      category_id: 'category-1',
      total_price: 100,
      quantity: 2,
    },
  ];

  it('throws when coupon code is invalid', async () => {
    const useCase = new ValidateCouponUseCase(makeRepository(null));

    await expect(
      useCase.execute('NOPE', customerId, 100, items),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws when coupon is inactive', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(makeCoupon({ is_active: false })),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('Coupon is no longer active');
  });

  it('throws when coupon is not started yet', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(
        makeCoupon({ start_at: new Date('2999-01-01T00:00:00.000Z') }),
      ),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('Coupon is not yet valid');
  });

  it('throws when coupon is expired', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(
        makeCoupon({ end_at: new Date('2000-01-01T00:00:00.000Z') }),
      ),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('Coupon has expired');
  });

  it('throws when usage limit is reached', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(makeCoupon({ usage_limit: 5, usage_count: 5 })),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('Coupon usage limit reached');
  });

  it('throws when min order value is not met', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(makeCoupon({ min_order_value: new Prisma.Decimal(200) })),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('Minimum order value of 200 required');
  });

  it('throws when customer reached per user limit', async () => {
    const useCase = new ValidateCouponUseCase(makeRepository(makeCoupon(), 1));

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow('You have reached the usage limit for this coupon');
  });

  it('throws when entering a quantity tier coupon manually', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(
        makeCoupon({
          rule_type: coupon_rule_type.QUANTITY_TIER,
          target: discount_target.PRODUCT,
        }),
      ),
    );

    await expect(
      useCase.execute('SUMMER2026', customerId, 100, items),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns full subtotal for all-order coupons', async () => {
    const useCase = new ValidateCouponUseCase(makeRepository(makeCoupon()));

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).resolves.toMatchObject({
      applicable_subtotal: 100,
      applicable_quantity: 2,
    });
  });

  it('filters applicable subtotal by product target', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(
        makeCoupon({
          target: discount_target.PRODUCT,
          products: [
            { id: 'product-2' },
            { id: 'product-3' },
          ] as NonNullable<MockCoupon>['products'],
        }),
      ),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 150, [
        ...items,
        {
          product_id: 'product-2',
          category_id: 'category-1',
          total_price: 50,
          quantity: 1,
        },
      ]),
    ).resolves.toMatchObject({
      applicable_subtotal: 50,
      applicable_quantity: 1,
    });
  });

  it('throws when product target does not match cart items', async () => {
    const useCase = new ValidateCouponUseCase(
      makeRepository(
        makeCoupon({
          target: discount_target.PRODUCT,
          products: [
            { id: 'product-2' },
          ] as NonNullable<MockCoupon>['products'],
        }),
      ),
    );

    await expect(
      useCase.execute('SAVE10', customerId, 100, items),
    ).rejects.toThrow(
      'This coupon is not applicable to any products in your cart',
    );
  });
});
