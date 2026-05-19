-- AlterTable
ALTER TABLE "order_refund" ADD COLUMN "order_refund_code" TEXT;

-- Backfill existing refund rows with stable sequential codes.
WITH numbered_refunds AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (ORDER BY "created_at", "id") AS row_number
    FROM "order_refund"
)
UPDATE "order_refund" AS refund
SET "order_refund_code" = 'ORF' || LPAD(numbered_refunds.row_number::TEXT, 6, '0')
FROM numbered_refunds
WHERE refund."id" = numbered_refunds."id";

ALTER TABLE "order_refund" ALTER COLUMN "order_refund_code" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "order_refund_order_refund_code_key" ON "order_refund"("order_refund_code");
