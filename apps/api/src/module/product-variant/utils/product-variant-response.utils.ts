import type { User } from '@prisma/client';
import {
  canViewPrivatePricing,
  omitPrivatePricing,
} from 'common/utils/private-pricing.util';

export function serializeProductVariantForAccess<T extends object>(
  variant: T,
  currentUser?: Pick<User, 'role'> | null,
): T {
  if (canViewPrivatePricing(currentUser)) return variant;

  const safeVariant = omitPrivatePricing(variant) as T & {
    product?: object | null;
  };

  if (!safeVariant.product) return safeVariant;

  return {
    ...safeVariant,
    product: omitPrivatePricing(safeVariant.product),
  };
}
