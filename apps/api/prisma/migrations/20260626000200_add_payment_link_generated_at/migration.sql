ALTER TABLE "payment"
  ADD COLUMN IF NOT EXISTS "payment_link_generated_at" TIMESTAMP(3);
