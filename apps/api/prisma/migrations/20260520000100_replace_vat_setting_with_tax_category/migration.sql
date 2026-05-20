CREATE TABLE "tax_category" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "rate" DECIMAL(5, 2) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tax_category_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "tax_category_code_key" ON "tax_category"("code");
CREATE INDEX "tax_category_is_active_idx" ON "tax_category"("is_active");
CREATE INDEX "tax_category_is_default_idx" ON "tax_category"("is_default");

INSERT INTO "tax_category" (
  "code",
  "name",
  "description",
  "rate",
  "is_active",
  "is_default",
  "updated_at"
)
VALUES
  ('STANDARD', 'Standard VAT', 'UK standard VAT rate for most goods and services.', 20, true, true, CURRENT_TIMESTAMP),
  ('REDUCED', 'Reduced VAT', 'UK reduced VAT rate.', 5, true, false, CURRENT_TIMESTAMP),
  ('ZERO', 'Zero VAT', 'UK zero-rated goods.', 0, true, false, CURRENT_TIMESTAMP),
  ('EXEMPT', 'VAT Exempt', 'VAT exempt or outside scope.', 0, true, false, CURRENT_TIMESTAMP);

ALTER TABLE "product"
  ADD COLUMN "tax_category_id" UUID;

UPDATE "product"
SET "tax_category_id" = (SELECT "id" FROM "tax_category" WHERE "code" = 'STANDARD')
WHERE "tax_category_id" IS NULL;

ALTER TABLE "product"
  ALTER COLUMN "tax_category_id" SET NOT NULL;

CREATE INDEX "product_tax_category_id_idx" ON "product"("tax_category_id");

ALTER TABLE "product"
  ADD CONSTRAINT "product_tax_category_id_fkey"
  FOREIGN KEY ("tax_category_id") REFERENCES "tax_category"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "order_item"
  ADD COLUMN "tax_category_id" UUID,
  ADD COLUMN "tax_category_code" TEXT,
  ADD COLUMN "tax_category_name" TEXT,
  ADD COLUMN "tax_rate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "tax_amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "tax_label" TEXT NOT NULL DEFAULT 'VAT';

UPDATE "order_item"
SET
  "tax_category_id" = product."tax_category_id",
  "tax_category_code" = tax_category."code",
  "tax_category_name" = tax_category."name",
  "tax_rate" = COALESCE(tax_category."rate", 0),
  "tax_amount" = CASE
    WHEN COALESCE(tax_category."rate", 0) > 0 AND "order_item"."total_price" > 0
      THEN ROUND(("order_item"."total_price" * tax_category."rate") / (100 + tax_category."rate"), 2)
    ELSE 0
  END,
  "tax_label" = 'VAT'
FROM "product" product
LEFT JOIN "tax_category" tax_category ON tax_category."id" = product."tax_category_id"
WHERE "order_item"."product_id" = product."id";

UPDATE "order"
SET
  "vat_amount" = COALESCE(item_tax."tax_amount", 0),
  "vat_enabled" = COALESCE(item_tax."tax_amount", 0) > 0,
  "vat_rate" = CASE
    WHEN COALESCE(item_tax."tax_amount", 0) > 0 THEN 20
    ELSE 0
  END,
  "vat_label" = 'VAT',
  "tax_mode" = 'INCLUDED'
FROM (
  SELECT "order_id", ROUND(SUM("tax_amount"), 2) AS "tax_amount"
  FROM "order_item"
  GROUP BY "order_id"
) AS item_tax
WHERE "order"."id" = item_tax."order_id";

DROP TABLE IF EXISTS "vat_setting";
