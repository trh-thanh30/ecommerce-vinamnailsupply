-- Add Stripe Checkout payment link tracking for admin-created orders.
ALTER TABLE "payment"
  ADD COLUMN "checkout_session_id" TEXT,
  ADD COLUMN "payment_link_url" TEXT,
  ADD COLUMN "payment_link_expires_at" TIMESTAMP(3);

CREATE UNIQUE INDEX "payment_checkout_session_id_key" ON "payment"("checkout_session_id");
CREATE INDEX "payment_checkout_session_id_idx" ON "payment"("checkout_session_id");
