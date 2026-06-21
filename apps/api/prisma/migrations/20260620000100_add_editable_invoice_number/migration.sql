ALTER TABLE "order" ADD COLUMN "invoice_number" TEXT;

UPDATE "order"
SET "invoice_number" = "order_code"
WHERE "invoice_number" IS NULL;

CREATE UNIQUE INDEX "order_invoice_number_key" ON "order"("invoice_number");

CREATE TABLE "invoice_number_change" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "previous_number" TEXT NOT NULL,
    "new_number" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "changed_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoice_number_change_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "invoice_number_change_order_id_created_at_idx"
ON "invoice_number_change"("order_id", "created_at");

CREATE INDEX "invoice_number_change_changed_by_id_idx"
ON "invoice_number_change"("changed_by_id");

ALTER TABLE "invoice_number_change"
ADD CONSTRAINT "invoice_number_change_order_id_fkey"
FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "invoice_number_change"
ADD CONSTRAINT "invoice_number_change_changed_by_id_fkey"
FOREIGN KEY ("changed_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
