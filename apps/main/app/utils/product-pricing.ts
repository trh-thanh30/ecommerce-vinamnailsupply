import { type Product, type ProductVariant } from '@repo/shared';

type PriceVariant = {
  price?: number;
  display_price?: number;
  display_compare_price?: number | null;
  price_tier?: 'PUBLIC' | 'WHOLESALE';
};

export function getVariantPrice(variant: PriceVariant): number {
  return Number(variant.display_price ?? variant.price ?? 0);
}

export function getLowestPricedVariant(product: Product): ProductVariant | undefined {
  const variants = product.variants ?? [];
  const activeVariants = variants.filter((variant) => variant.is_active);
  const priceableVariants = activeVariants.length > 0 ? activeVariants : variants;

  return priceableVariants.reduce<ProductVariant | undefined>((lowest, variant) => {
    if (!lowest) return variant;
    return getVariantPrice(variant) < getVariantPrice(lowest) ? variant : lowest;
  }, undefined);
}

export function getAvailableQuantity(item?: { quantity?: number | null } | null): number {
  return Math.max(0, item?.quantity ?? 0);
}

export function getInStockVariants(product: Product): ProductVariant[] {
  return (product.variants ?? []).filter(
    (variant) => variant.is_active && getAvailableQuantity(variant) > 0,
  );
}

export function getLowestPricedInStockVariant(product: Product): ProductVariant | undefined {
  return getInStockVariants(product).reduce<ProductVariant | undefined>((lowest, variant) => {
    if (!lowest) return variant;
    return getVariantPrice(variant) < getVariantPrice(lowest) ? variant : lowest;
  }, undefined);
}

export function getProductAvailableQuantity(product: Product): number {
  const activeVariants = (product.variants ?? []).filter((variant) => variant.is_active);

  if (activeVariants.length) {
    return activeVariants.reduce((total, variant) => total + getAvailableQuantity(variant), 0);
  }

  return getAvailableQuantity(product);
}

export function isProductOutOfStock(product: Product): boolean {
  return getProductAvailableQuantity(product) <= 0;
}

export function getProductCardPricing(product: Product) {
  const lowestVariant = getLowestPricedInStockVariant(product) ?? getLowestPricedVariant(product);
  if (lowestVariant) {
    return {
      price: getVariantPrice(lowestVariant),
      comparePrice: lowestVariant.display_compare_price ?? null,
      priceTier: lowestVariant.price_tier ?? product.price_tier,
      variantId: lowestVariant.id,
      isVariantPrice: true,
      availableQuantity: getAvailableQuantity(lowestVariant),
    };
  }

  return {
    price: Number(product.display_price ?? product.sale_price ?? product.base_price),
    comparePrice: product.display_compare_price ?? null,
    priceTier: product.price_tier,
    variantId: undefined,
    isVariantPrice: false,
    availableQuantity: getAvailableQuantity(product),
  };
}
