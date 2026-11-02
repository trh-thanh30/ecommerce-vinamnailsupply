import { customer_tier } from '@prisma/client';
import { normalizeOptionalWholesalePrice, resolvePrice } from '../price.util';

describe('resolvePrice', () => {
  it('gives wholesale customers the lower sale price when it beats wholesale', () => {
    expect(
      resolvePrice({
        basePrice: 100,
        salePrice: 70,
        wholesalePrice: 80,
        customerTier: customer_tier.WHOLESALE,
      }),
    ).toEqual({
      display_price: 70,
      display_compare_price: 100,
      price_tier: 'PUBLIC',
    });
  });

  it('treats a zero product wholesale price as not configured', () => {
    expect(
      resolvePrice({
        basePrice: 100,
        wholesalePrice: 0,
        customerTier: customer_tier.WHOLESALE,
      }),
    ).toEqual({
      display_price: 100,
      display_compare_price: null,
      price_tier: 'PUBLIC',
    });
  });

  it('inherits product wholesale pricing when variant wholesale is zero', () => {
    expect(
      resolvePrice({
        basePrice: 100,
        wholesalePrice: 70,
        variantPrice: 90,
        variantWholesalePrice: 0,
        customerTier: customer_tier.WHOLESALE,
      }),
    ).toEqual({
      display_price: 70,
      display_compare_price: 90,
      price_tier: 'WHOLESALE',
    });
  });

  it('prefers a configured variant wholesale price over the product price', () => {
    expect(
      resolvePrice({
        basePrice: 100,
        wholesalePrice: 70,
        variantPrice: 90,
        variantWholesalePrice: 60,
        customerTier: customer_tier.WHOLESALE,
      }),
    ).toEqual({
      display_price: 60,
      display_compare_price: 90,
      price_tier: 'WHOLESALE',
    });
  });

  it('normalizes an explicit zero without changing omitted values', () => {
    expect(normalizeOptionalWholesalePrice(0)).toBeNull();
    expect(normalizeOptionalWholesalePrice(null)).toBeNull();
    expect(normalizeOptionalWholesalePrice(undefined)).toBeUndefined();
    expect(normalizeOptionalWholesalePrice(70)).toBe(70);
  });
});
