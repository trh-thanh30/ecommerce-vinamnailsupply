ALTER TABLE "shipping_setting"
ADD COLUMN "regular_shipping_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "regular_shipping_fee" DECIMAL(12, 2) NOT NULL DEFAULT 8,
ADD COLUMN "regular_free_shipping_min_order_value" DECIMAL(12, 2) NOT NULL DEFAULT 150,
ADD COLUMN "combine_regular_fee_with_measured" BOOLEAN NOT NULL DEFAULT false;

UPDATE "shipping_setting"
SET "free_shipping_min_order_value" = 150
WHERE "free_shipping_min_order_value" = 50;
