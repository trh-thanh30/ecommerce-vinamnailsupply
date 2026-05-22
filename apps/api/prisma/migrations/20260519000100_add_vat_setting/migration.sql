CREATE TABLE "vat_setting" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "vat_enabled" BOOLEAN NOT NULL DEFAULT true,
  "vat_rate" DECIMAL(5, 2) NOT NULL DEFAULT 20,
  "vat_label" TEXT NOT NULL DEFAULT 'VAT',
  "vat_included_label" TEXT NOT NULL DEFAULT 'VAT included',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "vat_setting_pkey" PRIMARY KEY ("id")
);
