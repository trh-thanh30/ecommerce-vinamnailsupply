ALTER TABLE "invoice_setting"
ADD COLUMN IF NOT EXISTS "template_colors" JSONB NOT NULL DEFAULT '{"default":{"primary":"#111827","secondary":"#6b7280","accent":"#f3f4f6"},"modern":{"primary":"#111827","secondary":"#6b7280","accent":"#f3f4f6"},"receipt":{"primary":"#111827","secondary":"#6b7280","accent":"#f3f4f6"}}';

