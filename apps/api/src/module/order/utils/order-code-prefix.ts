import { fulfillment_method, payment_method } from '@prisma/client';

export const ORDER_CODE_PREFIX = {
  STANDARD: 'ORD',
  IN_STORE_CASH: 'VNT',
  LEGACY_IN_STORE_CASH: 'INV',
} as const;

export type OrderCodePrefix =
  (typeof ORDER_CODE_PREFIX)[keyof typeof ORDER_CODE_PREFIX];

const ORDER_CODE_PREFIXES = Object.values(ORDER_CODE_PREFIX);

export function resolveOrderCodePrefix(
  orderCode: string,
): OrderCodePrefix | null {
  const normalizedCode = orderCode.trim().toUpperCase();

  return (
    ORDER_CODE_PREFIXES.find((prefix) => normalizedCode.startsWith(prefix)) ??
    null
  );
}

export function hasMatchingOrderCodePrefix(value: string, orderCode: string) {
  const expectedPrefix = resolveOrderCodePrefix(orderCode);
  return expectedPrefix
    ? value.trim().toUpperCase().startsWith(expectedPrefix)
    : false;
}

export function resolveAdminOrderCodePrefix({
  fulfillmentMethod,
  paymentType,
}: {
  fulfillmentMethod: fulfillment_method;
  paymentType?: string;
}): OrderCodePrefix {
  return fulfillmentMethod === fulfillment_method.PICKUP &&
    paymentType === payment_method.CASH
    ? ORDER_CODE_PREFIX.IN_STORE_CASH
    : ORDER_CODE_PREFIX.STANDARD;
}
