-- AlterTable
ALTER TABLE "product" ADD COLUMN     "avg_rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "rating_1_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rating_2_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rating_3_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rating_4_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rating_5_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "review_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "review" ALTER COLUMN "is_approved" SET DEFAULT false;

-- CreateTable
CREATE TABLE "review_image" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,

    CONSTRAINT "review_image_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "review_image" ADD CONSTRAINT "review_image_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_image" ADD CONSTRAINT "review_image_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "asset"("id") ON DELETE CASCADE ON UPDATE CASCADE;
