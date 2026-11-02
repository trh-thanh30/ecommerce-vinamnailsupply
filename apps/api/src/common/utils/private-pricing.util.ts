import { user_role, type User } from '@prisma/client';

type PricingAccessUser = Pick<User, 'role'>;

export function canViewPrivatePricing(
  user?: PricingAccessUser | null,
): boolean {
  return user?.role === user_role.ADMIN || user?.role === user_role.STAFF;
}

export function omitPrivatePricing<T extends object>(value: T): T {
  const safeValue = { ...value } as T & {
    wholesale_price?: unknown;
    cost_price?: unknown;
  };
  delete safeValue.wholesale_price;
  delete safeValue.cost_price;
  return safeValue;
}
