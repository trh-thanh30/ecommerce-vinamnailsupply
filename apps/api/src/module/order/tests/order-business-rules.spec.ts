import { order_refund_summary_status, order_status } from '@prisma/client';
import { assertCanUpdateOrderStatus } from '../use-cases/order-business-rules';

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
  });
});
