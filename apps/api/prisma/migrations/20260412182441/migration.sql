/*
  Warnings:

  - You are about to drop the column `user_id` on the `address` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `cart` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `coupon_usage` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `order` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `wishlist` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[customer_id]` on the table `cart` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[customer_id,order_item_id]` on the table `review` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[customer_id]` on the table `wishlist` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `customer_id` to the `address` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_id` to the `coupon_usage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_id` to the `order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_id` to the `review` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "address" DROP CONSTRAINT "address_user_id_fkey";

-- DropForeignKey
ALTER TABLE "cart" DROP CONSTRAINT "cart_user_id_fkey";

-- DropForeignKey
ALTER TABLE "coupon_usage" DROP CONSTRAINT "coupon_usage_user_id_fkey";

-- DropForeignKey
ALTER TABLE "order" DROP CONSTRAINT "order_user_id_fkey";

-- DropForeignKey
ALTER TABLE "review" DROP CONSTRAINT "review_user_id_fkey";

-- DropForeignKey
ALTER TABLE "wishlist" DROP CONSTRAINT "wishlist_user_id_fkey";

-- DropIndex
DROP INDEX "address_user_id_idx";

-- DropIndex
DROP INDEX "cart_user_id_key";

-- DropIndex
DROP INDEX "coupon_usage_coupon_id_user_id_idx";

-- DropIndex
DROP INDEX "order_user_id_idx";

-- DropIndex
DROP INDEX "review_user_id_order_item_id_key";

-- DropIndex
DROP INDEX "wishlist_user_id_idx";

-- DropIndex
DROP INDEX "wishlist_user_id_key";

-- AlterTable
ALTER TABLE "address" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "cart" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID;

-- AlterTable
ALTER TABLE "coupon_usage" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "order" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "review" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "wishlist" DROP COLUMN "user_id",
ADD COLUMN     "customer_id" UUID;

-- CreateIndex
CREATE INDEX "address_customer_id_idx" ON "address"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_customer_id_key" ON "cart"("customer_id");

-- CreateIndex
CREATE INDEX "coupon_usage_coupon_id_customer_id_idx" ON "coupon_usage"("coupon_id", "customer_id");

-- CreateIndex
CREATE INDEX "customer_email_idx" ON "customer"("email");

-- CreateIndex
CREATE INDEX "customer_phone_idx" ON "customer"("phone");

-- CreateIndex
CREATE INDEX "order_customer_id_idx" ON "order"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_customer_id_order_item_id_key" ON "review"("customer_id", "order_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "wishlist_customer_id_key" ON "wishlist"("customer_id");

-- CreateIndex
CREATE INDEX "wishlist_customer_id_idx" ON "wishlist"("customer_id");

-- AddForeignKey
ALTER TABLE "address" ADD CONSTRAINT "address_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order" ADD CONSTRAINT "order_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart" ADD CONSTRAINT "cart_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
