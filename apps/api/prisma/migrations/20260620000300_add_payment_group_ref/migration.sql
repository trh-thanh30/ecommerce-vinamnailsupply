ALTER TABLE "payment" ADD COLUMN "group_ref" TEXT;

CREATE INDEX "payment_order_id_group_ref_idx"
ON "payment"("order_id", "group_ref");
