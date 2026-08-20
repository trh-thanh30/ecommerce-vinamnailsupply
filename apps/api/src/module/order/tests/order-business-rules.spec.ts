import {
  fulfillment_method,
  order_refund_summary_status,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import {
  assertCanUpdateOrderStatus,
  assertPaymentReadyForFulfillment,
  buildStatusUpdateData,
} from '../use-cases/order-business-rules';

describe('order business rules', () => {
  describe('assertCanUpdateOrderStatus', () => {
    it('blocks fulfillment status changes after a full refund', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CANCELLED,
            refund_status: order_refund_summary_status.REFUNDED,
          },
          order_status.PROCESSING,
        ),
      ).toThrow('Fully refunded orders cannot change fulfillment status');
    });

    it('allows idempotent status updates after a full refund', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CANCELLED,
            refund_status: order_refund_summary_status.REFUNDED,
          },
          order_status.CANCELLED,
        ),
      ).not.toThrow();
    });

    it('allows status updates when an order is only partially refunded', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.PROCESSING,
            refund_status: order_refund_summary_status.PARTIALLY_REFUNDED,
          },
          order_status.SHIPPING,
        ),
      ).not.toThrow();
    });

    it('allows pickup orders to complete without entering shipping', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.PROCESSING,
            fulfillment_method: fulfillment_method.PICKUP,
          },
          order_status.DELIVERED,
        ),
      ).not.toThrow();
    });

    it('prevents pickup orders from entering shipping', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.PROCESSING,
            fulfillment_method: fulfillment_method.PICKUP,
          },
          order_status.SHIPPING,
        ),
      ).toThrow('Pickup orders cannot move to Shipping');
    });

    it('allows pickup orders to transition CONFIRMED → PROCESSING', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CONFIRMED,
            fulfillment_method: fulfillment_method.PICKUP,
          },
          order_status.PROCESSING,
        ),
      ).not.toThrow();
    });

    it('allows an issued but unpaid order to enter cancellation', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.PROCESSING,
            invoice_number: 'INV000042',
          },
          order_status.CANCELLED,
        ),
      ).not.toThrow();
    });

    it('allows a cancelled order to return to its previous fulfillment status', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CANCELLED,
            refund_status: order_refund_summary_status.NONE,
            metadata: {
              cancellation: {
                previousStatus: order_status.PROCESSING,
                cancelledAt: '2026-08-20T00:00:00.000Z',
              },
            },
          },
          order_status.PROCESSING,
        ),
      ).not.toThrow();
    });

    it('prevents a cancelled order from restoring to a different status', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CANCELLED,
            metadata: {
              cancellation: {
                previousStatus: order_status.CONFIRMED,
                cancelledAt: '2026-08-20T00:00:00.000Z',
              },
            },
          },
          order_status.SHIPPING,
        ),
      ).toThrow('Cancelled orders can only return to their previous status');
    });

    it('blocks restoring a legacy cancelled order without trustworthy history', () => {
      expect(() =>
        assertCanUpdateOrderStatus(
          {
            status: order_status.CANCELLED,
            refund_status: order_refund_summary_status.NONE,
          },
          order_status.CONFIRMED,
        ),
      ).toThrow('Cancelled orders can only return to their previous status');
    });
  });

  describe('buildStatusUpdateData', () => {
    it('stores the previous status when cancelling without replacing other metadata', () => {
      expect(
        buildStatusUpdateData(order_status.CANCELLED, order_status.PROCESSING, {
          invoiceEmail: { status: 'SENT' },
        }),
      ).toEqual({
        status: order_status.CANCELLED,
        metadata: {
          invoiceEmail: { status: 'SENT' },
          cancellation: {
            previousStatus: order_status.PROCESSING,
            cancelledAt: expect.any(String),
          },
        },
      });
    });

    it('records restoration while preserving the original cancellation status', () => {
      expect(
        buildStatusUpdateData(order_status.PROCESSING, order_status.CANCELLED, {
          cancellation: {
            previousStatus: order_status.PROCESSING,
            cancelledAt: '2026-08-20T00:00:00.000Z',
          },
        }),
      ).toEqual({
        status: order_status.PROCESSING,
        metadata: {
          cancellation: {
            previousStatus: order_status.PROCESSING,
            cancelledAt: '2026-08-20T00:00:00.000Z',
            restoredAt: expect.any(String),
          },
        },
      });
    });
  });

  describe('assertPaymentReadyForFulfillment', () => {
    it('allows COD orders to ship while payment is pending', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.SHIPPING,
          [
            {
              status: payment_status.PENDING,
              payment_method: payment_method.CASH_ON_DELIVERY,
              amount: 100,
            },
          ],
          100,
        ),
      ).not.toThrow();
    });

    it('blocks unpaid non-COD orders from shipping', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.SHIPPING,
          [
            {
              status: payment_status.PENDING,
              payment_method: payment_method.STRIPE,
              amount: 100,
            },
          ],
          100,
        ),
      ).toThrow('Structured payments must equal the order total');
    });

    it('allows a fully paid mixed payment group to ship', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.SHIPPING,
          [
            {
              status: payment_status.PAID,
              payment_method: payment_method.CASH,
              amount: 40,
              group_ref: 'mixed-1',
            },
            {
              status: payment_status.PAID,
              payment_method: payment_method.CARD,
              amount: 60,
              group_ref: 'mixed-1',
            },
          ],
          100,
        ),
      ).not.toThrow();
    });

    it('blocks unpaid PICKUP orders from being marked as delivered', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.DELIVERED,
          [
            {
              status: payment_status.PENDING,
              payment_method: payment_method.STRIPE,
              amount: 150,
            },
          ],
          150,
        ),
      ).toThrow('Structured payments must equal the order total');
    });

    it('allows a paid PICKUP order to be marked as delivered', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.DELIVERED,
          [
            {
              status: payment_status.PAID,
              payment_method: payment_method.CASH,
              amount: 150,
            },
          ],
          150,
        ),
      ).not.toThrow();
    });

    it('skips payment guard for intermediate statuses (CONFIRMED, PROCESSING)', () => {
      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.PROCESSING,
          [
            {
              status: payment_status.PENDING,
              payment_method: payment_method.STRIPE,
              amount: 100,
            },
          ],
          100,
        ),
      ).not.toThrow();

      expect(() =>
        assertPaymentReadyForFulfillment(
          order_status.CONFIRMED,
          [
            {
              status: payment_status.PENDING,
              payment_method: payment_method.STRIPE,
              amount: 100,
            },
          ],
          100,
        ),
      ).not.toThrow();
    });
  });
});
