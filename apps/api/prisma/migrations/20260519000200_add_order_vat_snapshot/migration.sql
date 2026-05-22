CREATE TYPE "tax_mode" AS ENUM ('EXCLUDED', 'INCLUDED');

ALTER TABLE "order"
  ADD COLUMN "vat_amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "vat_rate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "vat_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "vat_label" TEXT NOT NULL DEFAULT 'VAT',
  ADD COLUMN "tax_mode" "tax_mode" NOT NULL DEFAULT 'INCLUDED';

UPDATE "order"
SET
  "vat_enabled" = "total_amount" > 0,
  "vat_rate" = COALESCE((SELECT "vat_rate" FROM "vat_setting" WHERE "id" = 'default'), 20),
  "vat_label" = COALESCE((SELECT "vat_label" FROM "vat_setting" WHERE "id" = 'default'), 'VAT'),
  "vat_amount" = COALESCE(
    (
      SELECT ROUND(
        SUM(
          (
            "order_item"."total_price"
            * COALESCE((SELECT "vat_rate" FROM "vat_setting" WHERE "id" = 'default'), 20)
          )
          / (100 + COALESCE((SELECT "vat_rate" FROM "vat_setting" WHERE "id" = 'default'), 20))
        ),
        2
      )
      FROM "order_item"
      WHERE "order_item"."order_id" = "order"."id"
    ),
    ROUND(
      (
        "total_amount"
        * COALESCE((SELECT "vat_rate" FROM "vat_setting" WHERE "id" = 'default'), 20)
      )
      / (100 + COALESCE((SELECT "vat_rate" FROM "vat_setting" WHERE "id" = 'default'), 20)),
      2
    )
  ),
  "tax_mode" = 'INCLUDED';
