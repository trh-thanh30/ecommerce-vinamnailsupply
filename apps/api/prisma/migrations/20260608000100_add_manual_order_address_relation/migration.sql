ALTER TABLE "manual_order"
ADD COLUMN "address_id" UUID;

CREATE INDEX "manual_order_address_id_idx" ON "manual_order"("address_id");

ALTER TABLE "manual_order"
ADD CONSTRAINT "manual_order_address_id_fkey"
FOREIGN KEY ("address_id") REFERENCES "address"("id") ON DELETE SET NULL ON UPDATE CASCADE;
