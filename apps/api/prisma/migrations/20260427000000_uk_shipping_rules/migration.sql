-- AlterTable
ALTER TABLE "product"
ADD COLUMN "is_physical" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "length" DECIMAL(8,2),
ADD COLUMN "width" DECIMAL(8,2),
ADD COLUMN "height" DECIMAL(8,2),
ADD COLUMN "parcel_type" TEXT,
ADD COLUMN "is_liquid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "is_flammable" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "product_variant"
ADD COLUMN "weight" DECIMAL(8,2),
ADD COLUMN "length" DECIMAL(8,2),
ADD COLUMN "width" DECIMAL(8,2),
ADD COLUMN "height" DECIMAL(8,2);

-- CreateTable
CREATE TABLE "shipping_zone" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'UK',
    "postcode_pattern" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_zone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_carrier" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_carrier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_service" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "supports_liquid" BOOLEAN NOT NULL DEFAULT true,
    "supports_flammable" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_rate" (
    "id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "parcel_type" TEXT NOT NULL,
    "weight_from" DECIMAL(8,2) NOT NULL,
    "weight_to" DECIMAL(8,2) NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_rate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shipping_zone_code_key" ON "shipping_zone"("code");

-- CreateIndex
CREATE INDEX "shipping_zone_country_postcode_pattern_idx" ON "shipping_zone"("country", "postcode_pattern");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_carrier_code_key" ON "shipping_carrier"("code");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_service_code_key" ON "shipping_service"("code");

-- CreateIndex
CREATE INDEX "shipping_service_carrier_id_idx" ON "shipping_service"("carrier_id");

-- CreateIndex
CREATE INDEX "shipping_rate_zone_id_parcel_type_weight_from_weight_to_idx" ON "shipping_rate"("zone_id", "parcel_type", "weight_from", "weight_to");

-- CreateIndex
CREATE INDEX "shipping_rate_service_id_idx" ON "shipping_rate"("service_id");

-- AddForeignKey
ALTER TABLE "shipping_service" ADD CONSTRAINT "shipping_service_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "shipping_carrier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rate" ADD CONSTRAINT "shipping_rate_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "shipping_zone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rate" ADD CONSTRAINT "shipping_rate_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "shipping_service"("id") ON DELETE CASCADE ON UPDATE CASCADE;
