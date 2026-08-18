-- Allow orders to exist before an invoice is issued. PostgreSQL unique indexes
-- permit multiple NULL values, so the existing uniqueness guarantee is kept for
-- every issued invoice number.
ALTER TABLE "order"
ALTER COLUMN "invoice_number" DROP NOT NULL,
ADD COLUMN "invoice_issued_at" TIMESTAMP(3);

-- The first manual issuance has no previous invoice number to audit.
ALTER TABLE "invoice_number_change"
ALTER COLUMN "previous_number" DROP NOT NULL;

CREATE INDEX "order_invoice_issued_at_idx"
ON "order"("invoice_issued_at");

-- A row counter is used instead of a PostgreSQL SEQUENCE so allocating a number
-- can be rolled back with the order transaction without leaving a sequence gap.
CREATE TABLE "invoice_sequence" (
    "key" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "current_value" BIGINT NOT NULL DEFAULT 0,
    "padding" INTEGER NOT NULL DEFAULT 6,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_sequence_pkey" PRIMARY KEY ("key"),
    CONSTRAINT "invoice_sequence_current_value_check" CHECK ("current_value" >= 0),
    CONSTRAINT "invoice_sequence_padding_check" CHECK ("padding" > 0)
);

-- Preserve every historical invoice number. Only values already belonging to
-- the new INV<number> series influence its starting point; custom/manual series
-- remain untouched and independent.
INSERT INTO "invoice_sequence" (
    "key",
    "prefix",
    "current_value",
    "padding",
    "created_at",
    "updated_at"
)
SELECT
    'default',
    'INV',
    COALESCE(
        MAX(SUBSTRING("invoice_number" FROM '^INV([0-9]+)$')::BIGINT),
        0
    ),
    6,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "order"
WHERE "invoice_number" ~ '^INV[0-9]+$';
