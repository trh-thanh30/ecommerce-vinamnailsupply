ALTER TABLE "invoice_setting"
ALTER COLUMN "show_sku" SET DEFAULT false;

UPDATE "invoice_setting" SET "show_sku" = false WHERE "id" = 'default';
