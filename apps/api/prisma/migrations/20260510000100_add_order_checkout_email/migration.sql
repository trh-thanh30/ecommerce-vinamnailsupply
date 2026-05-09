ALTER TABLE "order" ADD COLUMN "email" TEXT;

CREATE INDEX "order_email_idx" ON "order"("email");
