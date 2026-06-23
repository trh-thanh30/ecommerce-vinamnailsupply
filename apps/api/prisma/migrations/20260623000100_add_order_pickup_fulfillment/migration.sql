CREATE TYPE "fulfillment_method" AS ENUM ('SHIPPING', 'PICKUP');

ALTER TABLE "order"
ADD COLUMN "fulfillment_method" "fulfillment_method" NOT NULL DEFAULT 'SHIPPING',
ALTER COLUMN "customer_id" DROP NOT NULL,
ALTER COLUMN "receiver_name" DROP NOT NULL,
ALTER COLUMN "receiver_phone" DROP NOT NULL,
ALTER COLUMN "shipping_address" DROP NOT NULL,
ALTER COLUMN "zip_code" DROP NOT NULL;

ALTER TABLE "order" DROP CONSTRAINT IF EXISTS "order_customer_id_fkey";
ALTER TABLE "order"
ADD CONSTRAINT "order_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customer"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
