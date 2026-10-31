-- Keep existing order item fulfillment in sync with the order-level workflow.
UPDATE "order_item" AS item
SET
  "fulfillment_status" = CASE
    WHEN parent."status" = 'CANCELLED'
      THEN 'CANCELLED'::"order_item_fulfillment_status"
    WHEN item."quantity" - item."refunded_qty" - item."cancelled_qty" <= 0
      THEN 'CANCELLED'::"order_item_fulfillment_status"
    WHEN item."refunded_qty" > 0 OR item."cancelled_qty" > 0
      THEN 'PARTIALLY_CANCELLED'::"order_item_fulfillment_status"
    WHEN parent."status" IN ('PENDING', 'CONFIRMED')
      THEN 'PENDING'::"order_item_fulfillment_status"
    WHEN parent."status" = 'PROCESSING'
      THEN 'PROCESSING'::"order_item_fulfillment_status"
    WHEN parent."status" = 'SHIPPING'
      THEN 'SHIPPING'::"order_item_fulfillment_status"
    WHEN parent."status" = 'DELIVERED'
      THEN 'DELIVERED'::"order_item_fulfillment_status"
    ELSE item."fulfillment_status"
  END,
  "shipped_qty" = CASE
    WHEN parent."status" IN ('SHIPPING', 'DELIVERED')
      THEN GREATEST(
        0,
        item."quantity" - item."refunded_qty" - item."cancelled_qty"
      )
    WHEN parent."status" IN ('PENDING', 'CONFIRMED', 'PROCESSING') THEN 0
    ELSE item."shipped_qty"
  END,
  "delivered_qty" = CASE
    WHEN parent."status" = 'DELIVERED'
      THEN GREATEST(
        0,
        item."quantity" - item."refunded_qty" - item."cancelled_qty"
      )
    WHEN parent."status" IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING') THEN 0
    ELSE item."delivered_qty"
  END
FROM "order" AS parent
WHERE parent."id" = item."order_id";
