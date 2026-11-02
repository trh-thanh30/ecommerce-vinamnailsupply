import { Prisma, customer_tier } from '@prisma/client';

export type PriceTier = 'PUBLIC' | 'WHOLESALE';

type PriceValue = Prisma.Decimal | number | null | undefined;

export interface ResolvedPriceResult {
  display_price: number;
  display_compare_price: number | null;
  price_tier: PriceTier;
}

export function resolveEffectivePrice(input: {
  basePrice: PriceValue;
  salePrice?: PriceValue;
  wholesalePrice?: PriceValue;
  variantPrice?: PriceValue;
  variantWholesalePrice?: PriceValue;
  customerTier?: customer_tier | null;
}) {
  return resolvePrice(input).display_price;
}

export function resolvePrice(input: {
  basePrice: PriceValue;
  salePrice?: PriceValue;
  wholesalePrice?: PriceValue;
  variantPrice?: PriceValue;
  variantWholesalePrice?: PriceValue;
  customerTier?: customer_tier | null;
}): ResolvedPriceResult {
  const publicPrice = resolvePublicPrice(input);
  const selectedTier =
    input.customerTier === customer_tier.WHOLESALE ? 'WHOLESALE' : 'PUBLIC';
  const wholesalePrice = resolveWholesalePrice(input);

  if (
    selectedTier === 'WHOLESALE' &&
    wholesalePrice !== null &&
    wholesalePrice > 0 &&
    wholesalePrice < publicPrice
  ) {
    return {
      display_price: wholesalePrice,
      display_compare_price: publicPrice,
      price_tier: 'WHOLESALE',
    };
  }

  return {
    display_price: publicPrice,
    display_compare_price: resolvePublicComparePrice(input),
    price_tier: 'PUBLIC',
  };
}

function resolvePublicPrice(input: {
  basePrice: PriceValue;
  salePrice?: PriceValue;
  variantPrice?: PriceValue;
}) {
  const variantPrice = toNumber(input.variantPrice);
  if (variantPrice !== null) {
    return variantPrice;
  }

  const basePrice = toNumber(input.basePrice) ?? 0;
  const salePrice = toNumber(input.salePrice);

  if (salePrice !== null && salePrice > 0 && salePrice < basePrice) {
    return salePrice;
  }

  return basePrice;
}

function resolvePublicComparePrice(input: {
  basePrice: PriceValue;
  salePrice?: PriceValue;
  variantPrice?: PriceValue;
}) {
  const variantPrice = toNumber(input.variantPrice);
  if (variantPrice !== null) {
    return null;
  }

  const basePrice = toNumber(input.basePrice);
  const salePrice = toNumber(input.salePrice);

  if (
    basePrice !== null &&
    salePrice !== null &&
    salePrice > 0 &&
    salePrice < basePrice
  ) {
    return basePrice;
  }

  return null;
}

function resolveWholesalePrice(input: {
  wholesalePrice?: PriceValue;
  variantWholesalePrice?: PriceValue;
}) {
  const variantWholesalePrice = toNumber(input.variantWholesalePrice);
  if (variantWholesalePrice !== null && variantWholesalePrice > 0) {
    return variantWholesalePrice;
  }

  const productWholesalePrice = toNumber(input.wholesalePrice);
  return productWholesalePrice !== null && productWholesalePrice > 0
    ? productWholesalePrice
    : null;
}

/**
 * Zero means that wholesale pricing is not configured. Preserve `undefined`
 * for omitted update fields and use `null` when an explicit zero clears a
 * stored price.
 */
export function normalizeOptionalWholesalePrice(
  value: PriceValue,
): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  const numericValue = Number(value);
  return numericValue === 0 ? null : numericValue;
}

function toNumber(value: PriceValue) {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value);
}
