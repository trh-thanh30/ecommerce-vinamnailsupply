CREATE TYPE "homepage_product_section_fallback" AS ENUM (
    'LATEST_PRODUCTS',
    'MOST_VIEWED',
    'BEST_SELLERS',
    'NONE'
);

CREATE TYPE "homepage_product_section_selection_mode" AS ENUM (
    'DEFAULT_ALGORITHM',
    'MANUAL',
    'CATEGORY'
);

CREATE TYPE "homepage_product_section_category_sort" AS ENUM (
    'LATEST',
    'MOST_VIEWED',
    'BEST_SELLERS'
);

CREATE TABLE "homepage_product_section" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "storefront_setting_id" TEXT NOT NULL DEFAULT 'default',
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "selection_mode" "homepage_product_section_selection_mode" NOT NULL DEFAULT 'DEFAULT_ALGORITHM',
    "fallback_strategy" "homepage_product_section_fallback" NOT NULL,
    "category_id" UUID,
    "category_sort" "homepage_product_section_category_sort" NOT NULL DEFAULT 'LATEST',
    "include_descendants" BOOLEAN NOT NULL DEFAULT true,
    "product_limit" INTEGER NOT NULL DEFAULT 20,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "homepage_product_section_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "homepage_product_section_pinned_product" (
    "section_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "homepage_product_section_pinned_product_pkey" PRIMARY KEY ("section_id", "product_id")
);

CREATE TABLE "homepage_product_section_excluded_product" (
    "section_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "homepage_product_section_excluded_product_pkey" PRIMARY KEY ("section_id", "product_id")
);

CREATE UNIQUE INDEX "homepage_product_section_storefront_setting_id_key_key"
ON "homepage_product_section"("storefront_setting_id", "key");

CREATE INDEX "homepage_product_section_storefront_setting_id_position_idx"
ON "homepage_product_section"("storefront_setting_id", "position");

CREATE INDEX "homepage_product_section_category_id_idx"
ON "homepage_product_section"("category_id");

CREATE INDEX "homepage_product_section_pinned_product_section_id_position_idx"
ON "homepage_product_section_pinned_product"("section_id", "position");

CREATE INDEX "homepage_product_section_pinned_product_product_id_idx"
ON "homepage_product_section_pinned_product"("product_id");

CREATE INDEX "homepage_product_section_excluded_product_product_id_idx"
ON "homepage_product_section_excluded_product"("product_id");

ALTER TABLE "homepage_product_section"
ADD CONSTRAINT "homepage_product_section_storefront_setting_id_fkey"
FOREIGN KEY ("storefront_setting_id") REFERENCES "storefront_setting"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "homepage_product_section"
ADD CONSTRAINT "homepage_product_section_category_id_fkey"
FOREIGN KEY ("category_id") REFERENCES "category"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "homepage_product_section_pinned_product"
ADD CONSTRAINT "homepage_product_section_pinned_product_section_id_fkey"
FOREIGN KEY ("section_id") REFERENCES "homepage_product_section"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "homepage_product_section_pinned_product"
ADD CONSTRAINT "homepage_product_section_pinned_product_product_id_fkey"
FOREIGN KEY ("product_id") REFERENCES "product"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "homepage_product_section_excluded_product"
ADD CONSTRAINT "homepage_product_section_excluded_product_section_id_fkey"
FOREIGN KEY ("section_id") REFERENCES "homepage_product_section"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "homepage_product_section_excluded_product"
ADD CONSTRAINT "homepage_product_section_excluded_product_product_id_fkey"
FOREIGN KEY ("product_id") REFERENCES "product"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- A settings row may not exist yet because the API historically returned defaults
-- without persisting them. Persist it now so every installation receives the three
-- built-in sections.
INSERT INTO "storefront_setting" ("id", "created_at", "updated_at")
VALUES ('default', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Preserve the current section limits while moving the homepage configuration to
-- the normalized model. The stable keys are used by the application during the
-- compatibility period and by later admin-management work.
INSERT INTO "homepage_product_section" (
    "id",
    "storefront_setting_id",
    "key",
    "title",
    "selection_mode",
    "fallback_strategy",
    "product_limit",
    "is_active",
    "position",
    "created_at",
    "updated_at"
)
SELECT
    '00000000-0000-4000-8000-000000000001'::UUID,
    "id",
    'most-viewed',
    'MOST VIEWED',
    'DEFAULT_ALGORITHM'::"homepage_product_section_selection_mode",
    'MOST_VIEWED'::"homepage_product_section_fallback",
    "home_most_viewed_limit",
    true,
    0,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "storefront_setting"
WHERE "id" = 'default'
ON CONFLICT ("storefront_setting_id", "key") DO NOTHING;

INSERT INTO "homepage_product_section" (
    "id",
    "storefront_setting_id",
    "key",
    "title",
    "selection_mode",
    "fallback_strategy",
    "product_limit",
    "is_active",
    "position",
    "created_at",
    "updated_at"
)
SELECT
    '00000000-0000-4000-8000-000000000002'::UUID,
    "id",
    'latest-products',
    'LATEST PRODUCTS',
    'DEFAULT_ALGORITHM'::"homepage_product_section_selection_mode",
    'LATEST_PRODUCTS'::"homepage_product_section_fallback",
    "home_latest_products_limit",
    true,
    1,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "storefront_setting"
WHERE "id" = 'default'
ON CONFLICT ("storefront_setting_id", "key") DO NOTHING;

INSERT INTO "homepage_product_section" (
    "id",
    "storefront_setting_id",
    "key",
    "title",
    "selection_mode",
    "fallback_strategy",
    "product_limit",
    "is_active",
    "position",
    "created_at",
    "updated_at"
)
SELECT
    '00000000-0000-4000-8000-000000000003'::UUID,
    "id",
    'best-sellers',
    'BEST SELLERS',
    'DEFAULT_ALGORITHM'::"homepage_product_section_selection_mode",
    'BEST_SELLERS'::"homepage_product_section_fallback",
    "home_best_sellers_limit",
    true,
    2,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "storefront_setting"
WHERE "id" = 'default'
ON CONFLICT ("storefront_setting_id", "key") DO NOTHING;
