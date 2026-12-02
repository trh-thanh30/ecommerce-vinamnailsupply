import { Prisma } from '@prisma/client';
import { RefundHelper } from '../utils/refund-hellper';

describe('RefundHelper', () => {
  const helper = new RefundHelper({} as never, {} as never);
  const order = {
    subtotal: new Prisma.Decimal(165),
    discount_amount: new Prisma.Decimal(0),
  };
  const freeItem = {
    quantity: 100,
    refunded_qty: 0,
    refunded_amount: new Prisma.Decimal(0),
    total_price: new Prisma.Decimal(0),
  };

  it('allows a zero-value item when it belongs to a full refund', () => {
    const amount = helper.calculateItemRefundAmount(order, freeItem, 100, {
      allowZeroAmount: true,
    });

    expect(amount.equals(0)).toBe(true);
  });

  it('rejects a zero-value item in a partial refund', () => {
    expect(() => helper.calculateItemRefundAmount(order, freeItem, 1)).toThrow(
      'This order item has no refundable amount left',
    );
  });
});
