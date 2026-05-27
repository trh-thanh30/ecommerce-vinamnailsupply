-- CreateEnum
CREATE TYPE "order_refund_summary_status" AS ENUM ('NONE', 'PARTIALLY_REFUNDED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "order_item_fulfillment_status" AS ENUM ('PENDING', 'PROCESSING', 'SHIPPABLE', 'PARTIALLY_CANCELLED', 'CANCELLED', 'SHIPPING', 'DELIVERED');

-- AlterTable
ALTER TABLE "order"
ADD COLUMN "refund_status" "order_refund_summary_status" NOT NULL DEFAULT 'NONE';

-- AlterTable
ALTER TABLE "order_item"
ADD COLUMN "cancelled_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "shipped_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "delivered_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "fulfillment_status" "order_item_fulfillment_status" NOT NULL DEFAULT 'PENDING';

-- Backfill refund summary from legacy order.status values.
UPDATE "order"
SET "refund_status" = 'PARTIALLY_REFUNDED'
WHERE "status" = 'PARTIALLY_REFUNDED';

UPDATE "order"
SET "refund_status" = 'REFUNDED'
WHERE "status" = 'REFUNDED';

-- Move legacy refund values out of the fulfillment status column.
UPDATE "order"
SET "status" = 'PROCESSING'
WHERE "status" = 'PARTIALLY_REFUNDED';

UPDATE "order"
SET "status" = 'CANCELLED'
WHERE "status" = 'REFUNDED';

-- Backfill item fulfillment from existing refund quantities.
UPDATE "order_item"
SET "fulfillment_status" = CASE
  WHEN "refunded_qty" >= "quantity" THEN 'CANCELLED'::"order_item_fulfillment_status"
  WHEN "refunded_qty" > 0 THEN 'PARTIALLY_CANCELLED'::"order_item_fulfillment_status"
  ELSE 'PENDING'::"order_item_fulfillment_status"
END;

-- Indexes
CREATE INDEX "order_refund_summary_status_idx" ON "order"("refund_status");
CREATE INDEX "order_item_fulfillment_status_idx" ON "order_item"("fulfillment_status");
