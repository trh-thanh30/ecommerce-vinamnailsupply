ALTER TABLE "storefront_setting"
ADD COLUMN "campaign_banners" JSONB NOT NULL DEFAULT '[]';
