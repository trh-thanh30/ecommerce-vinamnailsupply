import {
  order_item_fulfillment_status,
  order_status,
  type Prisma,
} from '@prisma/client';

type OrderItemFulfillmentInput = {
  quantity: number;
  refunded_qty: number;
  cancelled_qty: number;
  shipped_qty: number;
  delivered_qty: number;
  fulfillment_status: order_item_fulfillment_status;
};

function resolveFulfillmentStatus(
  orderStatus: order_status,
  item: OrderItemFulfillmentInput,
  remainingQuantity: number,
) {
  if (orderStatus === order_status.CANCELLED || remainingQuantity <= 0) {
    return order_item_fulfillment_status.CANCELLED;
  }

  if (item.refunded_qty > 0 || item.cancelled_qty > 0) {
    return order_item_fulfillment_status.PARTIALLY_CANCELLED;
  }

  switch (orderStatus) {
    case order_status.PENDING:
    case order_status.CONFIRMED:
      return order_item_fulfillment_status.PENDING;
    case order_status.PROCESSING:
      return order_item_fulfillment_status.PROCESSING;
    case order_status.SHIPPING:
      return order_item_fulfillment_status.SHIPPING;
    case order_status.DELIVERED:
      return order_item_fulfillment_status.DELIVERED;
    default:
      return item.fulfillment_status;
  }
}

export function buildOrderItemFulfillmentUpdate(
  orderStatus: order_status,
  item: OrderItemFulfillmentInput,
): Prisma.OrderItemUpdateInput {
  const remainingQuantity = Math.max(
    0,
    item.quantity - item.refunded_qty - item.cancelled_qty,
  );
  const fulfillmentStatus = resolveFulfillmentStatus(
    orderStatus,
    item,
    remainingQuantity,
  );

  if (orderStatus === order_status.SHIPPING) {
    return {
      fulfillment_status: fulfillmentStatus,
      shipped_qty: remainingQuantity,
      delivered_qty: 0,
    };
  }

  if (orderStatus === order_status.DELIVERED) {
    return {
      fulfillment_status: fulfillmentStatus,
      shipped_qty: remainingQuantity,
      delivered_qty: remainingQuantity,
    };
  }

  if (
    orderStatus === order_status.PENDING ||
    orderStatus === order_status.CONFIRMED ||
    orderStatus === order_status.PROCESSING
  ) {
    return {
      fulfillment_status: fulfillmentStatus,
      shipped_qty: 0,
      delivered_qty: 0,
    };
  }

  return { fulfillment_status: fulfillmentStatus };
}
