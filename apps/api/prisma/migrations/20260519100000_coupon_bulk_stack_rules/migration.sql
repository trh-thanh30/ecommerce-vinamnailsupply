ALTER TABLE "coupon"
ADD COLUMN "allow_coupon_stacking" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "allow_loyalty_stacking" BOOLEAN NOT NULL DEFAULT false;
