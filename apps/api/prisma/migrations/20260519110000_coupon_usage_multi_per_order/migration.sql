-- Allow an order to record multiple coupon usages, including auto-applied quantity discounts.
DROP INDEX IF EXISTS "coupon_usage_order_id_key";

CREATE INDEX IF NOT EXISTS "coupon_usage_order_id_idx" ON "coupon_usage"("order_id");
