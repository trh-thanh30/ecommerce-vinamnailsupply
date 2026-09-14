import { fulfillment_method, payment_method } from '@prisma/client';
import {
  hasMatchingOrderCodePrefix,
  ORDER_CODE_PREFIX,
  resolveAdminOrderCodePrefix,
  resolveOrderCodePrefix,
} from '../utils/order-code-prefix';

describe('resolveAdminOrderCodePrefix', () => {
  it('uses VNT for cash paid in-store pickup orders', () => {
    expect(
      resolveAdminOrderCodePrefix({
        fulfillmentMethod: fulfillment_method.PICKUP,
        paymentType: payment_method.CASH,
      }),
    ).toBe(ORDER_CODE_PREFIX.IN_STORE_CASH);
  });

  it.each([
    [fulfillment_method.SHIPPING, payment_method.CASH],
    [fulfillment_method.PICKUP, payment_method.CARD],
    [fulfillment_method.PICKUP, payment_method.BANK_TRANSFER],
    [fulfillment_method.PICKUP, payment_method.STRIPE],
    [fulfillment_method.PICKUP, payment_method.CASH_ON_DELIVERY],
    [fulfillment_method.PICKUP, 'MIXED'],
  ])(
    'keeps ORD for fulfillment %s and payment %s',
    (fulfillmentMethod, paymentType) => {
      expect(
        resolveAdminOrderCodePrefix({ fulfillmentMethod, paymentType }),
      ).toBe(ORDER_CODE_PREFIX.STANDARD);
    },
  );
});

describe('order code prefix matching', () => {
  it.each([
    ['ORD000001', ORDER_CODE_PREFIX.STANDARD],
    ['ORD-ADMIN-001', ORDER_CODE_PREFIX.STANDARD],
    ['VNT000001', ORDER_CODE_PREFIX.IN_STORE_CASH],
    ['INV000001', ORDER_CODE_PREFIX.LEGACY_IN_STORE_CASH],
  ])('resolves %s to %s', (orderCode, expectedPrefix) => {
    expect(resolveOrderCodePrefix(orderCode)).toBe(expectedPrefix);
  });

  it('returns null for unsupported legacy prefixes', () => {
    expect(resolveOrderCodePrefix('ONLINE000001')).toBeNull();
  });

  it('accepts custom invoice formats only when their prefix matches the order', () => {
    expect(hasMatchingOrderCodePrefix('ORD-2026-001', 'ORD000001')).toBe(true);
    expect(hasMatchingOrderCodePrefix('INV-2026-001', 'ORD000001')).toBe(false);
  });
});
