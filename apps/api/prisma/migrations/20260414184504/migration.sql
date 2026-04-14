/*
  Warnings:

  - You are about to alter the column `original_price` on the `combo` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `combo_price` on the `combo` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `max_discount` on the `coupon` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `min_order_value` on the `coupon` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `subtotal` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `discount_amount` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `shipping_fee` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `total_amount` on the `order` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `unit_price` on the `order_item` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `total_price` on the `order_item` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `amount` on the `payment` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `base_price` on the `product` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `sale_price` on the `product` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `cost_price` on the `product` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `price` on the `product_variant` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `cost_price` on the `product_variant` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `base_fee` on the `shipping_fee` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `per_km_fee` on the `shipping_fee` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `free_above` on the `shipping_fee` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.
  - You are about to alter the column `price` on the `wish_item` table. The data in that column could be lost. The data in that column will be cast from `Decimal(12,0)` to `Decimal(12,2)`.

*/
-- AlterTable
ALTER TABLE "combo" ALTER COLUMN "original_price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "combo_price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "coupon" ALTER COLUMN "max_discount" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "min_order_value" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "order" ALTER COLUMN "subtotal" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "discount_amount" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "shipping_fee" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "total_amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "order_item" ALTER COLUMN "unit_price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "total_price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "payment" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "product" ALTER COLUMN "base_price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "sale_price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "cost_price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "product_variant" ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "cost_price" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "shipping_fee" ALTER COLUMN "base_fee" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "per_km_fee" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "free_above" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "wish_item" ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2);
