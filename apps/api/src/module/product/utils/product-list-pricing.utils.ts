import { customer_tier, Prisma } from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/utils/price.util';

type PriceValue = Prisma.Decimal | number | null;

export type ProductPricingCandidate = {
  id: string;
  base_price: PriceValue;
  sale_price: PriceValue;
  wholesale_price: PriceValue;
  variants: Array<{
    price: PriceValue;
    wholesale_price: PriceValue;
    quantity: number;
    is_active: boolean;
  }>;
};

export type ResolvedProductPricingCandidate = {
  product: ProductPricingCandidate;
  price: number;
};

export type EffectivePriceFilter = {
  min?: number;
  max?: number;
};

const toFiniteNumber = (value: unknown): number | undefined => {
  if (value === null || value === undefined) return undefined;

  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

export function splitEffectivePriceFilter(where: Prisma.ProductWhereInput): {
  whereWithoutPrice: Prisma.ProductWhereInput;
  priceFilter?: EffectivePriceFilter;
} {
  const { base_price: rawPriceFilter, ...whereWithoutPrice } = where;

  if (!rawPriceFilter || typeof rawPriceFilter !== 'object') {
    return { whereWithoutPrice };
  }

  const decimalFilter = rawPriceFilter as Prisma.DecimalFilter<'Product'>;
  const min = toFiniteNumber(decimalFilter.gte ?? decimalFilter.gt);
  const max = toFiniteNumber(decimalFilter.lte ?? decimalFilter.lt);

  if (min === undefined && max === undefined) {
    return { whereWithoutPrice };
  }

  return {
    whereWithoutPrice,
    priceFilter: {
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
    },
  };
}

export function resolveProductListingPrice(
  product: ProductPricingCandidate,
  customerTier?: customer_tier,
): number {
  const activeVariants = product.variants.filter(
    (variant) => variant.is_active,
  );
  const inStockVariants = activeVariants.filter(
    (variant) => variant.quantity > 0,
  );
  const priceableVariants =
    inStockVariants.length > 0
      ? inStockVariants
      : activeVariants.length > 0
        ? activeVariants
        : product.variants;

  if (priceableVariants.length > 0) {
    return Math.min(
      ...priceableVariants.map((variant) =>
        resolveEffectivePrice({
          basePrice: product.base_price,
          salePrice: product.sale_price,
          wholesalePrice: product.wholesale_price,
          variantPrice: variant.price,
          variantWholesalePrice: variant.wholesale_price,
          customerTier,
        }),
      ),
    );
  }

  return resolveEffectivePrice({
    basePrice: product.base_price,
    salePrice: product.sale_price,
    wholesalePrice: product.wholesale_price,
    customerTier,
  });
}

export function resolveProductPricingCandidates(
  products: ProductPricingCandidate[],
  customerTier?: customer_tier,
): ResolvedProductPricingCandidate[] {
  return products.map((product) => ({
    product,
    price: resolveProductListingPrice(product, customerTier),
  }));
}

export function filterProductPricingCandidates(
  candidates: ResolvedProductPricingCandidate[],
  filter?: EffectivePriceFilter,
): ResolvedProductPricingCandidate[] {
  if (!filter) return candidates;

  return candidates.filter(
    ({ price }) =>
      (filter.min === undefined || price >= filter.min) &&
      (filter.max === undefined || price <= filter.max),
  );
}

export function sortProductPricingCandidates(
  candidates: ResolvedProductPricingCandidate[],
  direction: 'asc' | 'desc',
): ResolvedProductPricingCandidate[] {
  const multiplier = direction === 'asc' ? 1 : -1;

  return [...candidates].sort((left, right) => {
    const priceDifference = (left.price - right.price) * multiplier;
    if (priceDifference !== 0) return priceDifference;

    const idDifference =
      left.product.id < right.product.id
        ? -1
        : left.product.id > right.product.id
          ? 1
          : 0;
    return idDifference * multiplier;
  });
}

export function getEffectivePriceRange(
  candidates: ResolvedProductPricingCandidate[],
) {
  const max = candidates.reduce(
    (highestPrice, { price }) => Math.max(highestPrice, price),
    0,
  );

  return { min: 0, max: Math.ceil(max) };
}

export function getEffectivePriceSortDirection(
  orderBy: Record<string, 'asc' | 'desc'> | Record<string, 'asc' | 'desc'>[],
): 'asc' | 'desc' | undefined {
  const sortEntries = Array.isArray(orderBy) ? orderBy : [orderBy];
  const priceSort = sortEntries.find((entry) => entry.base_price);
  return priceSort?.base_price;
}

export function orderProductsByIds<T extends { id: string }>(
  products: T[],
  orderedIds: string[],
): T[] {
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );
  return orderedIds.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
}

export function constrainWhereToProductIds(
  where: Prisma.ProductWhereInput,
  productIds: string[],
): Prisma.ProductWhereInput {
  return {
    AND: [where, { id: { in: [...productIds].sort() } }],
  };
}
