import { customer_tier } from '@prisma/client';
import {
  filterProductPricingCandidates,
  resolveProductListingPrice,
  sortProductPricingCandidates,
  splitEffectivePriceFilter,
} from '../utils/product-list-pricing.utils';

const candidate = (overrides: Record<string, unknown> = {}) => ({
  id: 'product-1',
  base_price: 90,
  sale_price: null,
  wholesale_price: 60,
  quantity: 10,
  variants: [],
  ...overrides,
});

describe('product list effective pricing', () => {
  it('resolves the price for the current customer tier', () => {
    expect(resolveProductListingPrice(candidate())).toBe(90);
    expect(
      resolveProductListingPrice(candidate(), customer_tier.WHOLESALE),
    ).toBe(60);
  });

  it('matches product-card variant selection before resolving the price', () => {
    const product = candidate({
      variants: [
        {
          price: 40,
          wholesale_price: 20,
          quantity: 0,
          is_active: true,
        },
        {
          price: 80,
          wholesale_price: 50,
          quantity: 5,
          is_active: true,
        },
        {
          price: 10,
          wholesale_price: 5,
          quantity: 20,
          is_active: false,
        },
      ],
    });

    expect(resolveProductListingPrice(product, customer_tier.WHOLESALE)).toBe(
      50,
    );
  });

  it('extracts the legacy base-price range as an effective-price filter', () => {
    expect(
      splitEffectivePriceFilter({
        status: 'ACTIVE',
        base_price: { gte: 20, lte: 70 },
      }),
    ).toEqual({
      whereWithoutPrice: { status: 'ACTIVE' },
      priceFilter: { min: 20, max: 70 },
    });
  });

  it('filters and sorts by resolved prices with a stable id tie-breaker', () => {
    const candidates = [
      { product: candidate({ id: 'b', wholesale_price: 40 }), price: 40 },
      { product: candidate({ id: 'c', wholesale_price: 60 }), price: 60 },
      { product: candidate({ id: 'a', wholesale_price: 40 }), price: 40 },
    ];

    const filtered = filterProductPricingCandidates(candidates, {
      min: 30,
      max: 50,
    });

    expect(
      sortProductPricingCandidates(filtered, 'asc').map(({ product }) =>
        String(product.id),
      ),
    ).toEqual(['a', 'b']);
  });
});
