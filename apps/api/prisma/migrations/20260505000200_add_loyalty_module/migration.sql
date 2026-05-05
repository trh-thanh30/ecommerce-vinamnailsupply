-- CreateEnum
CREATE TYPE "loyalty_expiration_mode" AS ENUM ('NEVER', 'AFTER_DAYS', 'END_OF_YEAR');

-- CreateEnum
CREATE TYPE "loyalty_redemption_mode" AS ENUM ('ORDER_DISCOUNT', 'PRODUCT_SUBTOTAL');

-- CreateEnum
CREATE TYPE "loyalty_transaction_type" AS ENUM ('EARN', 'REDEEM', 'EXPIRE', 'ADJUST', 'REVERSAL');

-- AlterTable
ALTER TABLE "customer" ADD COLUMN "loyalty_points_balance" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "loyalty_setting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "money_per_point" DECIMAL(12,2) NOT NULL DEFAULT 1,
    "point_value" DECIMAL(12,2) NOT NULL DEFAULT 0.01,
    "award_after_payment" BOOLEAN NOT NULL DEFAULT false,
    "expiration_mode" "loyalty_expiration_mode" NOT NULL DEFAULT 'AFTER_DAYS',
    "expiration_days" INTEGER NOT NULL DEFAULT 365,
    "redemption_mode" "loyalty_redemption_mode" NOT NULL DEFAULT 'ORDER_DISCOUNT',
    "min_points_to_redeem" INTEGER NOT NULL DEFAULT 10,
    "max_redeem_percent" INTEGER NOT NULL DEFAULT 30,
    "allow_coupon_stacking" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "loyalty_setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loyalty_ledger" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "order_id" UUID,
    "type" "loyalty_transaction_type" NOT NULL,
    "points" INTEGER NOT NULL,
    "remaining_points" INTEGER,
    "monetary_value" DECIMAL(12,2),
    "description" TEXT,
    "expires_at" TIMESTAMP(3),
    "expired_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loyalty_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "loyalty_ledger_customer_id_created_at_idx" ON "loyalty_ledger"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "loyalty_ledger_order_id_idx" ON "loyalty_ledger"("order_id");

-- CreateIndex
CREATE INDEX "loyalty_ledger_type_idx" ON "loyalty_ledger"("type");

-- CreateIndex
CREATE INDEX "loyalty_ledger_expires_at_idx" ON "loyalty_ledger"("expires_at");

-- AddForeignKey
ALTER TABLE "loyalty_ledger" ADD CONSTRAINT "loyalty_ledger_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_ledger" ADD CONSTRAINT "loyalty_ledger_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
