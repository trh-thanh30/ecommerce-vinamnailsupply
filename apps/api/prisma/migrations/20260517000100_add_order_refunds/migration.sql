-- CreateEnum
CREATE TYPE "order_refund_type" AS ENUM ('FULL', 'PARTIAL');

-- CreateEnum
CREATE TYPE "order_refund_status" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "order_item_refund_status" AS ENUM ('NONE', 'REFUNDED');

-- AlterTable
ALTER TABLE "order_item"
ADD COLUMN "refund_status" "order_item_refund_status" NOT NULL DEFAULT 'NONE',
ADD COLUMN "refunded_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "refunded_amount" DECIMAL(12,2);

-- CreateTable
CREATE TABLE "order_refund" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "payment_id" UUID,
    "refund_type" "order_refund_type" NOT NULL,
    "reason" TEXT NOT NULL,
    "refund_amount" DECIMAL(12,2) NOT NULL,
    "stripe_refund_id" TEXT,
    "processed_by" UUID,
    "status" "order_refund_status" NOT NULL DEFAULT 'PENDING',
    "failure_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_refund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_refund_item" (
    "id" UUID NOT NULL,
    "order_refund_id" UUID NOT NULL,
    "order_item_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "refund_amount" DECIMAL(12,2) NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_refund_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_refund_order_id_idx" ON "order_refund"("order_id");

-- CreateIndex
CREATE INDEX "order_refund_payment_id_idx" ON "order_refund"("payment_id");

-- CreateIndex
CREATE INDEX "order_refund_refund_type_idx" ON "order_refund"("refund_type");

-- CreateIndex
CREATE INDEX "order_refund_status_idx" ON "order_refund"("status");

-- CreateIndex
CREATE INDEX "order_refund_created_at_idx" ON "order_refund"("created_at");

-- CreateIndex
CREATE INDEX "order_refund_item_order_refund_id_idx" ON "order_refund_item"("order_refund_id");

-- CreateIndex
CREATE INDEX "order_refund_item_order_item_id_idx" ON "order_refund_item"("order_item_id");

-- AddForeignKey
ALTER TABLE "order_refund" ADD CONSTRAINT "order_refund_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refund" ADD CONSTRAINT "order_refund_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refund" ADD CONSTRAINT "order_refund_processed_by_fkey" FOREIGN KEY ("processed_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refund_item" ADD CONSTRAINT "order_refund_item_order_refund_id_fkey" FOREIGN KEY ("order_refund_id") REFERENCES "order_refund"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refund_item" ADD CONSTRAINT "order_refund_item_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
