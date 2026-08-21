-- Maintain independent, transaction-safe invoice counters for ORD and INV.
-- Existing invoice identifiers are never rewritten. Each counter starts at the
-- greatest value observed in either the legacy sequence or canonical invoices.
INSERT INTO "invoice_sequence" (
    "key",
    "prefix",
    "current_value",
    "padding",
    "created_at",
    "updated_at"
)
SELECT
    series."prefix",
    series."prefix",
    GREATEST(
        COALESCE((
            SELECT MAX(sequence."current_value")
            FROM "invoice_sequence" AS sequence
            WHERE sequence."prefix" = series."prefix"
        ), 0),
        COALESCE((
            SELECT MAX(
                SUBSTRING("invoice_number" FROM CHAR_LENGTH(series."prefix") + 1)::BIGINT
            )
            FROM "order"
            WHERE "invoice_number" ~ ('^' || series."prefix" || '[0-9]+$')
        ), 0)
    ),
    6,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (VALUES ('ORD'), ('INV')) AS series("prefix")
ON CONFLICT ("key") DO UPDATE SET
    "prefix" = EXCLUDED."prefix",
    "current_value" = GREATEST(
        "invoice_sequence"."current_value",
        EXCLUDED."current_value"
    ),
    "updated_at" = CURRENT_TIMESTAMP;

-- Keep the legacy "default" row as a rollout compatibility bridge. The
-- previous API version still addresses that key, so removing it before the new
-- containers are healthy would break invoice issuance if deployment stops or
-- rolls back. NUM-102 ignores this row; remove it only in a later cleanup after
-- the new allocator has been stable in production.
