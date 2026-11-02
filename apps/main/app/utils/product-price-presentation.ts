type PriceTier = 'PUBLIC' | 'WHOLESALE';

export interface ProductPricePresentationInput {
  price: number;
  comparePrice?: number | null;
  priceTier?: PriceTier;
  isNew?: boolean;
}

export function resolveProductPricePresentation({
  price,
  comparePrice,
  priceTier,
  isNew = false,
}: ProductPricePresentationInput) {
  const hasComparePrice =
    comparePrice !== null && comparePrice !== undefined && comparePrice > price;
  const isWholesalePrice = priceTier === 'WHOLESALE' && hasComparePrice;
  const isSalePrice = !isWholesalePrice && hasComparePrice;
  const savingsPercent = hasComparePrice ? Math.round((1 - price / comparePrice) * 100) : 0;

  return {
    badgeText: isWholesalePrice ? 'SALON PRICE' : isSalePrice ? 'SALE' : isNew ? 'NEW' : null,
    hasComparePrice,
    isWholesalePrice,
    isSalePrice,
    savingsPercent,
  } as const;
}
