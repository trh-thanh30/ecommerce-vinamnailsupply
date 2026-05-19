-- AlterEnum
ALTER TYPE "payment_status" ADD VALUE 'PARTIALLY_REFUNDED';

-- AlterEnum
ALTER TYPE "order_item_refund_status" ADD VALUE 'PARTIALLY_REFUNDED';

-- AlterTable
ALTER TABLE "order_refund_item"
ADD COLUMN "return_to_inventory" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "restock_quantity" INTEGER NOT NULL DEFAULT 0;
