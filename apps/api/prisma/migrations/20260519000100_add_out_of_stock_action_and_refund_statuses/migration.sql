-- CreateEnum: out_of_stock_action
CREATE TYPE "out_of_stock_action" AS ENUM ('REFUND_AND_SHIP_REMAINDER', 'CONTACT_CUSTOMER');

-- AlterEnum: Add PROCESSING and MANUAL_REVIEW to order_refund_status
-- PostgreSQL requires individual ALTER TYPE for each new value
ALTER TYPE "order_refund_status" ADD VALUE 'PROCESSING';
ALTER TYPE "order_refund_status" ADD VALUE 'MANUAL_REVIEW';

-- AlterEnum: Add PARTIALLY_REFUNDED to order_status (before REFUNDED to keep logical order)
ALTER TYPE "order_status" ADD VALUE 'PARTIALLY_REFUNDED' BEFORE 'REFUNDED';

-- AlterTable: Add out_of_stock_action to order table
ALTER TABLE "order" ADD COLUMN "out_of_stock_action" "out_of_stock_action" NOT NULL DEFAULT 'CONTACT_CUSTOMER';
