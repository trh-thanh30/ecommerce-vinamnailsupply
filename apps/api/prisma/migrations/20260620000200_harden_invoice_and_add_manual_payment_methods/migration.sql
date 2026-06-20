UPDATE "order"
SET "invoice_number" = "order_code"
WHERE "invoice_number" IS NULL OR BTRIM("invoice_number") = '';

ALTER TABLE "order" ALTER COLUMN "invoice_number" SET NOT NULL;

ALTER TYPE "payment_method" ADD VALUE IF NOT EXISTS 'CASH';
ALTER TYPE "payment_method" ADD VALUE IF NOT EXISTS 'CARD';
