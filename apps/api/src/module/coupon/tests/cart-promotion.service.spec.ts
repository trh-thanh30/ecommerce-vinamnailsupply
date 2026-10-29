import {
  coupon_rule_type,
  coupon_type,
  customer_tier,
  discount_target,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CartWithItems } from '../../cart/repositories/cart.repository';
import { CartPromotionService } from '../../cart/use-cases/cart-promotion.service';

function makeCartItem(
  productId: string,
  quantity: number,
  unitPrice: number,
): CartWithItems['items'][number] {
  return {
    id: `cart-item-${productId}`,
    cart_id: 'cart-1',
    product_id: productId,
    variant_id: null,
    quantity,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
    product: {
      id: productId,
      name: productId,
      base_price: new Prisma.Decimal(unitPrice),
      sale_price: null,
      wholesale_price: null,
    },
    variant: null,
  } as CartWithItems['items'][number];
}

function makeCoupon(
  overrides: Partial<{
    id: string;
    code: string;
    usage_limit: number | null;
    usage_count: number;
    per_user_limit: number;
    usages: Array<{ id: string }>;
    products: Array<{ id: string }>;
    quantity_tiers: Array<{
      id: string;
      coupon_id: string;
      min_quantity: number;
      discount_value: Prisma.Decimal;
      max_discount: Prisma.Decimal | null;
      created_at: Date;
      updated_at: Date;
    }>;
  }> = {},
) {
  const id = overrides.id ?? 'coupon-1';

  return {
    id,
    code: overrides.code ?? 'SUMMER2026',
    name: 'Summer Sale',
    type: coupon_type.PERCENTAGE,
    rule_type: coupon_rule_type.QUANTITY_TIER,
    target: discount_target.PRODUCT,
    discount_value: new Prisma.Decimal(0),
    max_discount: null,
    min_order_value: null,
    usage_limit: overrides.usage_limit ?? null,
    usage_count: overrides.usage_count ?? 0,
    per_user_limit: overrides.per_user_limit ?? 1,
    is_active: true,
    start_at: null,
    end_at: null,
    allow_coupon_stacking: false,
    allow_loyalty_stacking: false,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
    products: overrides.products ?? [{ id: 'product-a' }],
    usages: overrides.usages ?? [],
    quantity_tiers: overrides.quantity_tiers ?? [
      {
        id: `${id}-tier-5`,
        coupon_id: id,
        min_quantity: 5,
        discount_value: new Prisma.Decimal(10),
        max_discount: null,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ],
  };
}

function makeService(coupons: ReturnType<typeof makeCoupon>[]) {
  const findMany = jest.fn().mockResolvedValue(coupons);
  const prisma = {
    coupon: {
      findMany,
    },
  } as unknown as PrismaService;

  return {
    service: new CartPromotionService(prisma),
    findMany,
  };
}

describe('CartPromotionService', () => {
  it('auto applies product quantity discount when exact quantity matches', async () => {
    const { service } = makeService([makeCoupon()]);
    const cart = {
      id: 'cart-1',
      items: [makeCartItem('product-a', 5, 20)],
    };

    const result = await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(result.summary).toEqual({
      subtotal: 100,
      discount_amount: 10,
      total: 90,
    });
    expect(result.items[0].applied_discount).toMatchObject({
      code: 'SUMMER2026',
      min_quantity: 5,
      discount_value: 10,
      discount_amount: 10,
    });
  });

  it('does not apply product quantity discount when quantity does not exactly match', async () => {
    const { service } = makeService([makeCoupon()]);
    const cart = {
      id: 'cart-1',
      items: [makeCartItem('product-a', 6, 20)],
    };

    const result = await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(result.summary).toEqual({
      subtotal: 120,
      discount_amount: 0,
      total: 120,
    });
    expect(result.items[0].applied_discount).toBeNull();
  });

  it('applies the same coupon independently per targeted product', async () => {
    const coupon = makeCoupon({
      products: [{ id: 'product-a' }, { id: 'product-b' }],
      quantity_tiers: [
        {
          id: 'tier-5',
          coupon_id: 'coupon-1',
          min_quantity: 5,
          discount_value: new Prisma.Decimal(5),
          max_discount: null,
          created_at: new Date('2026-01-01T00:00:00.000Z'),
          updated_at: new Date('2026-01-01T00:00:00.000Z'),
        },
        {
          id: 'tier-10',
          coupon_id: 'coupon-1',
          min_quantity: 10,
          discount_value: new Prisma.Decimal(10),
          max_discount: null,
          created_at: new Date('2026-01-01T00:00:00.000Z'),
          updated_at: new Date('2026-01-01T00:00:00.000Z'),
        },
      ],
    });
    const { service } = makeService([coupon]);
    const cart = {
      id: 'cart-1',
      items: [
        makeCartItem('product-a', 10, 75),
        makeCartItem('product-b', 5, 16),
      ],
    };

    const result = await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(result.summary).toEqual({
      subtotal: 830,
      discount_amount: 79,
      total: 751,
    });
    expect(result.items[0].line_discount_amount).toBe(75);
    expect(result.items[1].line_discount_amount).toBe(4);
  });

  it('does not apply coupons whose global usage limit is reached', async () => {
    const { service } = makeService([
      makeCoupon({ usage_limit: 1, usage_count: 1 }),
    ]);
    const cart = {
      id: 'cart-1',
      items: [makeCartItem('product-a', 5, 20)],
    };

    const result = await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(result.summary.discount_amount).toBe(0);
    expect(result.items[0].applied_discount).toBeNull();
  });

  it('does not apply coupons whose per-user limit is reached', async () => {
    const { service } = makeService([
      makeCoupon({ per_user_limit: 1, usages: [{ id: 'usage-1' }] }),
    ]);
    const cart = {
      id: 'cart-1',
      items: [makeCartItem('product-a', 5, 20)],
    };

    const result = await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(result.summary.discount_amount).toBe(0);
    expect(result.items[0].applied_discount).toBeNull();
  });

  it('queries min order value against current cart subtotal', async () => {
    const { service, findMany } = makeService([]);
    const cart = {
      id: 'cart-1',
      items: [makeCartItem('product-a', 5, 20)],
    };

    await service.applyProductQuantityDiscounts(
      cart,
      customer_tier.MEMBER,
      'customer-1',
    );

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            {
              OR: [
                { min_order_value: null },
                { min_order_value: { lte: 100 } },
              ],
            },
          ]),
        }),
      }),
    );
  });
});
