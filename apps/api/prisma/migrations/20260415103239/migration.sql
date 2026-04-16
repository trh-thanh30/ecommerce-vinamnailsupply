-- CreateEnum
CREATE TYPE "customer_tier" AS ENUM ('MEMBER', 'WHOLESALE');

-- AlterTable
ALTER TABLE "customer" ALTER COLUMN "phone" DROP NOT NULL;

-- AlterTable
ALTER TABLE "product" ADD COLUMN     "wholesale_price" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "product_variant" ADD COLUMN     "wholesale_price" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "customer_tier" "customer_tier" NOT NULL DEFAULT 'MEMBER';
