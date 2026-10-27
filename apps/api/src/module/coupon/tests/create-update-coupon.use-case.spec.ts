import {
  coupon_rule_type,
  coupon_type,
  discount_target,
  Prisma,
} from '@prisma/client';
import { CouponRepository } from '../repositories/coupon.repository';
import { CreateCouponUseCase } from '../use-cases/create-coupon.use-case';
import { GetCouponUseCase } from '../use-cases/get-coupon.use-case';
import { UpdateCouponUseCase } from '../use-cases/update-coupon.use-case';

function makeRepository() {
  const create = jest.fn().mockResolvedValue({ id: 'coupon-1' });
  const update = jest.fn().mockResolvedValue({ id: 'coupon-1' });
  const repository = {
    create,
    update,
  } as unknown as CouponRepository;

  return {
    repository,
    create,
    update,
  };
}

function makeCurrentCoupon(overrides: Record<string, unknown> = {}) {
  return {
    id: 'coupon-1',
    code: 'SUMMER2026',
    name: 'Summer Sale',
    type: coupon_type.PERCENTAGE,
    rule_type: coupon_rule_type.QUANTITY_TIER,
    target: discount_target.PRODUCT,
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
    products: [{ id: 'product-1' }],
    categories: [],
    quantity_tiers: [
      {
        id: 'tier-1',
        coupon_id: 'coupon-1',
        min_quantity: 5,
        discount_value: new Prisma.Decimal(5),
        max_discount: null,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
    ...overrides,
  };
}

describe('CreateCouponUseCase', () => {
  it('creates a flat coupon without quantity tiers', async () => {
    const { repository, create } = makeRepository();
    const useCase = new CreateCouponUseCase(repository);

    await useCase.execute({
      code: 'SAVE10',
      name: 'Save 10',
      type: coupon_type.PERCENTAGE,
      discount_value: 10,
      product_ids: ['product-1'],
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        rule_type: coupon_rule_type.FLAT,
        discount_value: expect.any(Prisma.Decimal),
        products: { connect: [{ id: 'product-1' }] },
        quantity_tiers: undefined,
      }),
    );
  });

  it('creates quantity tier coupon with sorted tier data', async () => {
    const { repository, create } = makeRepository();
    const useCase = new CreateCouponUseCase(repository);

    await useCase.execute({
      code: 'BULK',
      name: 'Bulk',
      type: coupon_type.PERCENTAGE,
      rule_type: coupon_rule_type.QUANTITY_TIER,
      target: discount_target.PRODUCT,
      discount_value: 0,
      product_ids: ['product-1'],
      quantity_tiers: [
        { min_quantity: 10, discount_value: 10 },
        { min_quantity: 5, discount_value: 5, max_discount: 20 },
      ],
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        rule_type: coupon_rule_type.QUANTITY_TIER,
        quantity_tiers: {
          create: [
            expect.objectContaining({ min_quantity: 5 }),
            expect.objectContaining({ min_quantity: 10 }),
          ],
        },
      }),
    );
  });
});

describe('UpdateCouponUseCase', () => {
  it('replaces tiers when updating quantity_tiers', async () => {
    const { repository, update } = makeRepository();
    const getCouponUseCase = {
      execute: jest.fn().mockResolvedValue(makeCurrentCoupon()),
    } as unknown as GetCouponUseCase;
    const useCase = new UpdateCouponUseCase(repository, getCouponUseCase);

    await useCase.execute('coupon-1', {
      quantity_tiers: [
        { min_quantity: 20, discount_value: 20 },
        { min_quantity: 10, discount_value: 10 },
      ],
    });

    expect(update).toHaveBeenCalledWith(
      'coupon-1',
      expect.objectContaining({
        quantity_tiers: {
          deleteMany: {},
          create: [
            expect.objectContaining({ min_quantity: 10 }),
            expect.objectContaining({ min_quantity: 20 }),
          ],
        },
      }),
    );
  });

  it('clears tiers when switching quantity tier coupon back to flat', async () => {
    const { repository, update } = makeRepository();
    const getCouponUseCase = {
      execute: jest.fn().mockResolvedValue(makeCurrentCoupon()),
    } as unknown as GetCouponUseCase;
    const useCase = new UpdateCouponUseCase(repository, getCouponUseCase);

    await useCase.execute('coupon-1', {
      rule_type: coupon_rule_type.FLAT,
    });

    expect(update).toHaveBeenCalledWith(
      'coupon-1',
      expect.objectContaining({
        rule_type: coupon_rule_type.FLAT,
        quantity_tiers: { deleteMany: {} },
      }),
    );
  });

  it('sets product relations when product_ids are provided', async () => {
    const { repository, update } = makeRepository();
    const getCouponUseCase = {
      execute: jest.fn().mockResolvedValue(makeCurrentCoupon()),
    } as unknown as GetCouponUseCase;
    const useCase = new UpdateCouponUseCase(repository, getCouponUseCase);

    await useCase.execute('coupon-1', {
      product_ids: ['product-2', 'product-3'],
    });

    expect(update).toHaveBeenCalledWith(
      'coupon-1',
      expect.objectContaining({
        products: { set: [{ id: 'product-2' }, { id: 'product-3' }] },
      }),
    );
  });
});
