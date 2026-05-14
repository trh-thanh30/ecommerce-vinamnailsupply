ALTER TABLE "product"
ADD COLUMN "no_free_shipping" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "shipping_setting" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL DEFAULT 'Default free shipping',
    "free_shipping_enabled" BOOLEAN NOT NULL DEFAULT true,
    "free_shipping_min_order_value" DECIMAL(12,2) NOT NULL DEFAULT 50,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_setting_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "shipping_setting_is_default_idx" ON "shipping_setting"("is_default");
CREATE INDEX "shipping_setting_created_at_idx" ON "shipping_setting"("created_at");

INSERT INTO "shipping_setting" (
    "name",
    "free_shipping_enabled",
    "free_shipping_min_order_value",
    "is_default",
    "updated_at"
) VALUES (
    'Default free shipping',
    true,
    50,
    true,
    CURRENT_TIMESTAMP
);
