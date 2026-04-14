import { Prisma } from '@prisma/client';

export function resolveEffectivePrice(input: {
  basePrice: Prisma.Decimal | number | null | undefined;
  salePrice?: Prisma.Decimal | number | null;
  variantPrice?: Prisma.Decimal | number | null;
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

function toNumber(value: Prisma.Decimal | number | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  return Number(value);
}
