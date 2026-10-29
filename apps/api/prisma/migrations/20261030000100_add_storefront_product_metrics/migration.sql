ALTER TABLE "storefront_setting"
ADD COLUMN "show_product_views" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "show_products_sold" BOOLEAN NOT NULL DEFAULT true;
