import { fulfillment_method, payment_method } from '@prisma/client';

export const ORDER_CODE_PREFIX = {
  STANDARD: 'ORD',
  IN_STORE_CASH: 'INV',
} as const;

export type OrderCodePrefix =
  (typeof ORDER_CODE_PREFIX)[keyof typeof ORDER_CODE_PREFIX];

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
