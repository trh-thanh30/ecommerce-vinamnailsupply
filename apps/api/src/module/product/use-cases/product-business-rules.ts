import { Prisma, User, customer_tier, user_role } from '@prisma/client';
import { MAX_PRODUCT_IMAGES } from '@repo/shared/core';
import { resolvePrice } from 'app/common/utils/price.util';
import { BadRequestError } from 'app/common/response';
import {
  canViewPrivatePricing,
  omitPrivatePricing,
} from 'common/utils/private-pricing.util';

export type ProductRequestUser = User & {
  customer_tier?: customer_tier;
};

export type ProductPricingUser = Pick<
  ProductRequestUser,
  'role' | 'customer_tier'
>;

export function canAccessInactiveProducts(
  user?: Pick<ProductPricingUser, 'role'> | null,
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
    throw new BadRequestError('Base price must be at least 0');
  }
  if (sale !== undefined && sale !== null && sale >= base) {
    throw new BadRequestError('Sale price must be lower than base price');
  }
  if (wholesale !== undefined && wholesale !== null && wholesale >= base) {
    throw new BadRequestError('Wholesale price must be lower than base price');
  }
  if (cost !== undefined && cost !== null && cost > base) {
    throw new BadRequestError('Cost price cannot be higher than base price');
  }
}

export function validateProductImageCount(
  images: unknown,
  uploadedImageCount = 0,
) {
  const existingImageCount = Array.isArray(images)
    ? images.filter(
        (image) => typeof image === 'string' && image.trim().length > 0,
      ).length
    : 0;

  if (existingImageCount + uploadedImageCount > MAX_PRODUCT_IMAGES) {
    throw new BadRequestError(
      `A product can have up to ${MAX_PRODUCT_IMAGES} images`,
    );
  }
}

export function validatePhysicalShippingFields(input: {
  is_physical?: boolean | string;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  parcel_type?: string;
  is_liquid?: boolean | string;
  is_big_size?: boolean | string;
  is_flammable?: boolean | string;
}) {
  const isEnabled = (value: boolean | string | undefined) =>
    value === true || value === 'true';
  const isDisabled = (value: boolean | string | undefined) =>
    value === false || value === 'false';
  const numericFields: Array<
    keyof Pick<typeof input, 'weight' | 'length' | 'width' | 'height'>
  > = ['weight', 'length', 'width', 'height'];

  for (const field of numericFields) {
    const value = input[field];
    if (value === undefined || value === null) continue;
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestError(`${field} must be at least 0`);
    }
  }

  if (
    input.parcel_type !== undefined &&
    !['LETTER', 'LARGE_LETTER', 'SMALL_PARCEL'].includes(input.parcel_type)
  ) {
    throw new BadRequestError(
      'Parcel type must be LETTER, LARGE_LETTER, or SMALL_PARCEL',
    );
  }

  if (
    !isDisabled(input.is_physical) &&
    (isEnabled(input.is_liquid) ||
      isEnabled(input.is_big_size) ||
      isEnabled(input.is_flammable))
  ) {
    const hasWeight = Number(input.weight ?? 0) > 0;
    const hasDimensions =
      Number(input.length ?? 0) > 0 &&
      Number(input.width ?? 0) > 0 &&
      Number(input.height ?? 0) > 0;

    if (!hasWeight && !hasDimensions) {
      throw new BadRequestError(
        'Liquid, flammable, or big size products require weight or full dimensions',
      );
    }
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
>(product: T, currentUser?: ProductPricingUser | null) {
  const customerTier = currentUser?.customer_tier;
  const includePrivatePricing = canViewPrivatePricing(currentUser);
  const resolvedPrice = resolvePrice({
    basePrice: product.base_price,
    salePrice: product.sale_price,
    wholesalePrice: product.wholesale_price,
    customerTier: customerTier as customer_tier | null | undefined,
  });

  const serializedProduct = {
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
        customerTier: customerTier as customer_tier | null | undefined,
      });

      const serializedVariant = {
        ...variant,
        display_price: variantResolvedPrice.display_price,
        display_compare_price: variantResolvedPrice.display_compare_price,
        price_tier: variantResolvedPrice.price_tier,
      };

      return includePrivatePricing
        ? serializedVariant
        : omitPrivatePricing(serializedVariant);
    }),
  };

  return includePrivatePricing
    ? serializedProduct
    : omitPrivatePricing(serializedProduct);
}
