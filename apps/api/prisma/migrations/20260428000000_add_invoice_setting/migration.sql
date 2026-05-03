CREATE TABLE "invoice_setting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "brand_name" TEXT NOT NULL DEFAULT 'Moonshie Gel & Polish',
    "business_address" TEXT NOT NULL DEFAULT 'Regent Street, Liverpool, United Kingdom, L3 7BN',
    "contact_email" TEXT NOT NULL DEFAULT 'vinamsupply@gmail.com',
    "seller_name" TEXT NOT NULL DEFAULT 'Moonshie Gel & Polish',
    "footer_note" TEXT NOT NULL DEFAULT 'This invoice was generated electronically.',
    "payment_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_setting_pkey" PRIMARY KEY ("id")
);

INSERT INTO "invoice_setting" (
    "id",
    "brand_name",
    "business_address",
    "contact_email",
    "seller_name",
    "footer_note",
    "updated_at"
) VALUES (
    'default',
    'Moonshie Gel & Polish',
    'Regent Street, Liverpool, United Kingdom, L3 7BN',
    'vinamsupply@gmail.com',
    'Moonshie Gel & Polish',
    'This invoice was generated electronically.',
    CURRENT_TIMESTAMP
) ON CONFLICT ("id") DO NOTHING;
