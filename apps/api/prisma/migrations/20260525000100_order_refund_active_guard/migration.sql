CREATE UNIQUE INDEX "order_refund_one_active_per_order_idx"
  ON "order_refund" ("order_id")
  WHERE "status" IN ('PENDING', 'PROCESSING', 'MANUAL_REVIEW');

CREATE UNIQUE INDEX "order_refund_stripe_refund_id_unique_idx"
  ON "order_refund" ("stripe_refund_id")
  WHERE "stripe_refund_id" IS NOT NULL;
