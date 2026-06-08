CREATE TYPE "manual_order_status" AS ENUM ('DRAFT', 'SUBMITTED', 'VOID');

CREATE TABLE "manual_order" (
  "id" UUID NOT NULL,
  "manual_order_code" TEXT NOT NULL,
  "invoice_number" TEXT NOT NULL,
  "invoice_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "manual_order_status" NOT NULL DEFAULT 'DRAFT',
  "customer_id" UUID NOT NULL,
  "customer_tier" "customer_tier" NOT NULL DEFAULT 'MEMBER',
  "receiver_name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "receiver_phone" TEXT NOT NULL,
  "shipping_address" TEXT NOT NULL,
  "zip_code" TEXT NOT NULL,
  "subtotal" DECIMAL(12, 2) NOT NULL,
  "discount_amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "shipping_fee" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "vat_enabled" BOOLEAN NOT NULL DEFAULT false,
  "vat_rate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "vat_label" TEXT NOT NULL DEFAULT 'VAT',
  "vat_amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "tax_mode" "tax_mode" NOT NULL DEFAULT 'INCLUDED',
  "total_amount" DECIMAL(12, 2) NOT NULL,
  "note" TEXT,
  "created_by_id" UUID NOT NULL,
  "updated_by_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "manual_order_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "manual_order_item" (
  "id" UUID NOT NULL,
  "manual_order_id" UUID NOT NULL,
  "product_id" UUID,
  "variant_id" UUID,
  "name" TEXT NOT NULL,
  "sku" TEXT,
  "attributes" JSONB,
  "image_url" TEXT,
  "unit_price" DECIMAL(12, 2) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "total_price" DECIMAL(12, 2) NOT NULL,
  "tax_category_id" UUID,
  "tax_category_code" TEXT,
  "tax_category_name" TEXT,
  "tax_rate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "tax_amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "tax_label" TEXT NOT NULL DEFAULT 'VAT',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "manual_order_item_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "manual_order_manual_order_code_key" ON "manual_order"("manual_order_code");
CREATE UNIQUE INDEX "manual_order_invoice_number_key" ON "manual_order"("invoice_number");
CREATE INDEX "manual_order_customer_id_idx" ON "manual_order"("customer_id");
CREATE INDEX "manual_order_status_idx" ON "manual_order"("status");
CREATE INDEX "manual_order_manual_order_code_idx" ON "manual_order"("manual_order_code");
CREATE INDEX "manual_order_invoice_number_idx" ON "manual_order"("invoice_number");
CREATE INDEX "manual_order_created_at_idx" ON "manual_order"("created_at");
CREATE INDEX "manual_order_item_manual_order_id_idx" ON "manual_order_item"("manual_order_id");
CREATE INDEX "manual_order_item_product_id_idx" ON "manual_order_item"("product_id");
CREATE INDEX "manual_order_item_variant_id_idx" ON "manual_order_item"("variant_id");

ALTER TABLE "manual_order"
ADD CONSTRAINT "manual_order_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "manual_order"
ADD CONSTRAINT "manual_order_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "manual_order"
ADD CONSTRAINT "manual_order_updated_by_id_fkey"
FOREIGN KEY ("updated_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "manual_order_item"
ADD CONSTRAINT "manual_order_item_manual_order_id_fkey"
FOREIGN KEY ("manual_order_id") REFERENCES "manual_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
