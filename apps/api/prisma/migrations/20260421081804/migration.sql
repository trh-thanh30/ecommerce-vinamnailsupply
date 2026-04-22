-- AlterTable
ALTER TABLE "shipping_fee" ADD COLUMN     "cod_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cod_max_order_value" DECIMAL(12,2),
ADD COLUMN     "cod_min_order_value" DECIMAL(12,2);
