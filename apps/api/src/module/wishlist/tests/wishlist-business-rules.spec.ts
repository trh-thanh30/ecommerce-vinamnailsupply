import { customer_tier, product_status } from '@prisma/client';
import {
  assertWishlistProductAvailable,
  resolveWishlistItemPrice,
  resolveWishlistVariant,
} from '../use-cases/wishlist-business-rules';

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-1',
    name: 'Product',
    is_deleted: false,
    status: product_status.ACTIVE,
    base_price: 100,
    sale_price: 80,
    wholesale_price: 70,
    variants: [],
    ...overrides,
  } as any;
}

describe('wishlist business rules', () => {
  it('rejects unavailable products', () => {
    expect(() => assertWishlistProductAvailable(null)).toThrow(
      'Product not found',
    );
    expect(() =>
      assertWishlistProductAvailable(product({ is_deleted: true })),
    ).toThrow('Product not found');
    expect(() =>
      assertWishlistProductAvailable(product({ status: product_status.DRAFT })),
    ).toThrow('Product not found');
  });

  it('requires valid variant selection for products with variants', () => {
    const item = product({
      variants: [
        {
          id: 'variant-1',
          name: 'Blue',
          price: 90,
          wholesale_price: 65,
        },
      ],
    });

    expect(() => resolveWishlistVariant(item)).toThrow(
      'Product has variants, please select a specific variant',
    );
    expect(() => resolveWishlistVariant(item, 'missing')).toThrow(
      'Variant not found or does not belong to this product',
    );
    expect(resolveWishlistVariant(item, 'variant-1')).toMatchObject({
      id: 'variant-1',
    });
  });

  it('resolves wishlist item price from product or variant pricing', () => {
    expect(resolveWishlistItemPrice(product(), customer_tier.MEMBER)).toBe(80);
    expect(resolveWishlistItemPrice(product(), customer_tier.WHOLESALE)).toBe(
      70,
    );

    const item = product({
      variants: [
        {
          id: 'variant-1',
          name: 'Blue',
          price: 90,
          wholesale_price: 65,
        },
      ],
    });
    const variant = resolveWishlistVariant(item, 'variant-1');

    expect(
      resolveWishlistItemPrice(item, customer_tier.WHOLESALE, variant),
    ).toBe(65);
  });
});
