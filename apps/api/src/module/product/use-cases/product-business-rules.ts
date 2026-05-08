import { BadRequestException } from '@nestjs/common';
import { Prisma, User, customer_tier, user_role } from '@prisma/client';
import { resolvePrice } from 'app/common/helpers/price.util';

export function canAccessInactiveProducts(
  user?: Pick<User, 'role'> | null,
): boolean {
  return user?.role === user_role.ADMIN || user?.role === user_role.STAFF;
}

export function validateProductPrices(
  base: number,
  sale?: number,
  wholesale?: number,
  cost?: number,
) {
  if (base < 0) {
    throw new BadRequestException('Base price must be at least 0');
  }
  if (sale !== undefined && sale !== null && sale >= base) {
    throw new BadRequestException('Sale price must be lower than base price');
  }
  if (wholesale !== undefined && wholesale !== null && wholesale >= base) {
    throw new BadRequestException(
      'Wholesale price must be lower than base price',
    );
  }
  if (cost !== undefined && cost !== null && cost > base) {
    throw new BadRequestException(
      'Cost price cannot be higher than base price',
    );
  }
}

export function validatePhysicalShippingFields(input: {
  is_physical?: boolean;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  parcel_type?: string;
}) {
  const numericFields: Array<
    keyof Pick<typeof input, 'weight' | 'length' | 'width' | 'height'>
  > = ['weight', 'length', 'width', 'height'];

  for (const field of numericFields) {
    const value = input[field];
    if (value === undefined || value === null) continue;
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException(`${field} must be at least 0`);
    }
  }

  if (
    input.parcel_type !== undefined &&
    !['LETTER', 'LARGE_LETTER', 'SMALL_PARCEL'].includes(input.parcel_type)
  ) {
    throw new BadRequestException(
      'Parcel type must be LETTER, LARGE_LETTER, or SMALL_PARCEL',
    );
  }
}

export function serializeProduct<
  T extends {
    base_price: Prisma.Decimal | number;
    sale_price: Prisma.Decimal | number | null;
    wholesale_price: Prisma.Decimal | number | null;
    variants: Array<{
      price: Prisma.Decimal | number;
      wholesale_price?: Prisma.Decimal | number | null;
    }>;
  },
>(product: T, customerTier?: customer_tier | null) {
  const resolvedPrice = resolvePrice({
    basePrice: product.base_price,
    salePrice: product.sale_price,
    wholesalePrice: product.wholesale_price,
    customerTier,
  });

  return {
    ...product,
    display_price: resolvedPrice.display_price,
    display_compare_price: resolvedPrice.display_compare_price,
    price_tier: resolvedPrice.price_tier,
    variants: product.variants.map((variant) => {
      const variantResolvedPrice = resolvePrice({
        basePrice: product.base_price,
        salePrice: product.sale_price,
        wholesalePrice: product.wholesale_price,
        variantPrice: variant.price,
        variantWholesalePrice: variant.wholesale_price,
        customerTier,
      });

      return {
        ...variant,
        display_price: variantResolvedPrice.display_price,
        display_compare_price: variantResolvedPrice.display_compare_price,
        price_tier: variantResolvedPrice.price_tier,
      };
    }),
  };
}
