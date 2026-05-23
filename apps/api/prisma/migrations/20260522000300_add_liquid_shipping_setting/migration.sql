ALTER TABLE "shipping_setting"
ADD COLUMN "liquid_shipping_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "liquid_shipping_fee_per_package" DECIMAL(12, 2) NOT NULL DEFAULT 8,
ADD COLUMN "liquid_units_per_package" INTEGER NOT NULL DEFAULT 4;
