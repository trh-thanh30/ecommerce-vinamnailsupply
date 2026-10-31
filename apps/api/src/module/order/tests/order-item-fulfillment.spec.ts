import { order_item_fulfillment_status, order_status } from '@prisma/client';
import { buildOrderItemFulfillmentUpdate } from '../helpers/order-item-fulfillment';

const item = {
  quantity: 3,
  refunded_qty: 0,
  cancelled_qty: 0,
  shipped_qty: 0,
  delivered_qty: 0,
  fulfillment_status: order_item_fulfillment_status.PENDING,
};

describe('buildOrderItemFulfillmentUpdate', () => {
  it('marks the full remaining quantity as delivered', () => {
    expect(
      buildOrderItemFulfillmentUpdate(order_status.DELIVERED, item),
    ).toEqual({
      fulfillment_status: order_item_fulfillment_status.DELIVERED,
      shipped_qty: 3,
      delivered_qty: 3,
    });
  });

  it('preserves partial cancellation while delivering the remaining quantity', () => {
    expect(
      buildOrderItemFulfillmentUpdate(order_status.DELIVERED, {
        ...item,
        refunded_qty: 1,
        fulfillment_status: order_item_fulfillment_status.PARTIALLY_CANCELLED,
      }),
    ).toEqual({
      fulfillment_status: order_item_fulfillment_status.PARTIALLY_CANCELLED,
      shipped_qty: 2,
      delivered_qty: 2,
    });
  });

  it('can restore an order item from cancelled to its processing state', () => {
    expect(
      buildOrderItemFulfillmentUpdate(order_status.PROCESSING, {
        ...item,
        fulfillment_status: order_item_fulfillment_status.CANCELLED,
      }),
    ).toEqual({
      fulfillment_status: order_item_fulfillment_status.PROCESSING,
      shipped_qty: 0,
      delivered_qty: 0,
    });
  });
});
