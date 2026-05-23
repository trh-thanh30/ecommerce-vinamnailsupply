CREATE TYPE "coupon_rule_type" AS ENUM ('FLAT', 'QUANTITY_TIER');

ALTER TABLE "coupon"
ADD COLUMN "rule_type" "coupon_rule_type" NOT NULL DEFAULT 'FLAT';

CREATE TABLE "coupon_quantity_tier" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "coupon_id" UUID NOT NULL,
    "min_quantity" INTEGER NOT NULL,
    "discount_value" DECIMAL(12,2) NOT NULL,
    "max_discount" DECIMAL(12,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coupon_quantity_tier_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "coupon_quantity_tier_coupon_id_min_quantity_key"
ON "coupon_quantity_tier"("coupon_id", "min_quantity");

CREATE INDEX "coupon_quantity_tier_coupon_id_idx"
ON "coupon_quantity_tier"("coupon_id");

ALTER TABLE "coupon_quantity_tier"
ADD CONSTRAINT "coupon_quantity_tier_coupon_id_fkey"
FOREIGN KEY ("coupon_id") REFERENCES "coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;
