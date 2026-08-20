import {
  order_item_refund_status,
  order_refund_status,
  order_refund_type,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import {
  assertAutomaticRefundSupported,
  assertRefundableItem,
  assertRefundableOrder,
} from '../use-cases/order-refund-business-rules';

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    status: order_status.CONFIRMED,
    payments: [
      {
        id: 'payment-1',
        status: payment_status.PAID,
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_123',
      },
    ],
    refunds: [],
    ...overrides,
  } as any;
}

describe('order refund business rules', () => {
  describe('assertRefundableOrder', () => {
    it('returns the paid payment for refundable order statuses', () => {
      const payment = assertRefundableOrder(makeOrder());

      expect(payment.id).toBe('payment-1');
    });

    it('allows processing orders with a partially refunded payment', () => {
      const payment = assertRefundableOrder(
        makeOrder({
          status: order_status.PROCESSING,
          payments: [
            {
              id: 'payment-1',
              status: payment_status.PARTIALLY_REFUNDED,
              payment_method: payment_method.STRIPE,
              transaction_id: 'pi_123',
            },
          ],
        }),
      );

      expect(payment.id).toBe('payment-1');
    });

    it('allows a paid cancelled order to be refunded separately', () => {
      const payment = assertRefundableOrder(
        makeOrder({ status: order_status.CANCELLED }),
      );

      expect(payment.id).toBe('payment-1');
    });

    it('rejects orders that are not refundable', () => {
      expect(() =>
        assertRefundableOrder(makeOrder({ status: order_status.PENDING })),
      ).toThrow(
        'Only CONFIRMED, PROCESSING, or CANCELLED orders can be refunded',
      );
    });

    it('rejects unpaid orders', () => {
      expect(() =>
        assertRefundableOrder(
          makeOrder({
            payments: [{ id: 'payment-1', status: payment_status.PENDING }],
          }),
        ),
      ).toThrow('Order has not been paid');
    });

    it('returns an anchor payment for a refundable mixed group', () => {
      const payment = assertRefundableOrder(
        makeOrder({
          payments: [
            {
              id: 'cash',
              group_ref: 'mixed-1',
              status: payment_status.PAID,
              payment_method: payment_method.CASH,
            },
            {
              id: 'card',
              group_ref: 'mixed-1',
              status: payment_status.PAID,
              payment_method: payment_method.CARD,
            },
          ],
        }),
      );

      expect(payment.id).toBe('cash');
    });

    it('rejects orders with an active full refund', () => {
      expect(() =>
        assertRefundableOrder(
          makeOrder({
            refunds: [
              {
                refund_type: order_refund_type.FULL,
                status: order_refund_status.MANUAL_REVIEW,
              },
            ],
          }),
        ),
      ).toThrow('Order already has a full refund');
    });

    it('rejects orders with a refund pending completion', () => {
      expect(() =>
        assertRefundableOrder(
          makeOrder({
            refunds: [
              {
                refund_type: order_refund_type.PARTIAL,
                status: order_refund_status.MANUAL_REVIEW,
              },
            ],
          }),
        ),
      ).toThrow('Order has a refund pending completion');
    });

    it('ignores failed full refunds', () => {
      const payment = assertRefundableOrder(
        makeOrder({
          refunds: [
            {
              refund_type: order_refund_type.FULL,
              status: order_refund_status.FAILED,
            },
          ],
        }),
      );

      expect(payment.id).toBe('payment-1');
    });
  });

  describe('assertAutomaticRefundSupported', () => {
    it('returns true for Stripe payment intents', () => {
      expect(
        assertAutomaticRefundSupported({
          payment_method: payment_method.STRIPE,
          transaction_id: 'pi_123',
        }),
      ).toBe(true);
    });

    it('returns false for offline payment methods', () => {
      expect(
        assertAutomaticRefundSupported({
          payment_method: payment_method.CASH_ON_DELIVERY,
          transaction_id: null,
        }),
      ).toBe(false);
    });

    it('rejects Stripe payments without a payment intent id', () => {
      expect(() =>
        assertAutomaticRefundSupported({
          payment_method: payment_method.STRIPE,
          transaction_id: 'ch_123',
        }),
      ).toThrow('No Stripe payment intent found for this order');
    });
  });

  describe('assertRefundableItem', () => {
    it('returns remaining refundable quantity', () => {
      expect(
        assertRefundableItem({
          id: 'item-1',
          quantity: 5,
          refunded_qty: 2,
          refund_status: order_item_refund_status.PARTIALLY_REFUNDED,
        }),
      ).toBe(3);
    });

    it('rejects fully refunded items', () => {
      expect(() =>
        assertRefundableItem({
          id: 'item-1',
          quantity: 1,
          refunded_qty: 1,
          refund_status: order_item_refund_status.REFUNDED,
        }),
      ).toThrow('This order item has already been refunded');
    });
  });
});
