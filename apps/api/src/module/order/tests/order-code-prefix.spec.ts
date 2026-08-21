import { fulfillment_method, payment_method } from '@prisma/client';
import {
  ORDER_CODE_PREFIX,
  resolveAdminOrderCodePrefix,
} from '../utils/order-code-prefix';

describe('resolveAdminOrderCodePrefix', () => {
  it('uses INV only for cash paid in-store pickup orders', () => {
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
    'uses ORD for fulfillment %s and payment %s',
    (fulfillmentMethod, paymentType) => {
      expect(
        resolveAdminOrderCodePrefix({ fulfillmentMethod, paymentType }),
      ).toBe(ORDER_CODE_PREFIX.STANDARD);
    },
  );
});
