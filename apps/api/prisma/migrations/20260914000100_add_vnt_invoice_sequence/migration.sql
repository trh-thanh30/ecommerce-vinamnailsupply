-- New admin-created in-store cash orders use the VNT series. Keep ORD and
-- legacy INV sequences unchanged so all other orders remain valid.
INSERT INTO "invoice_sequence" (
    "key",
    "prefix",
    "current_value",
    "padding",
    "created_at",
    "updated_at"
)
SELECT
    'VNT',
    'VNT',
    COALESCE((
        SELECT MAX(
            SUBSTRING("invoice_number" FROM 4)::BIGINT
        )
        FROM "order"
        WHERE "invoice_number" ~ '^VNT[0-9]+$'
    ), 0),
    6,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
ON CONFLICT ("key") DO UPDATE SET
    "prefix" = EXCLUDED."prefix",
    "current_value" = GREATEST(
        "invoice_sequence"."current_value",
        EXCLUDED."current_value"
    ),
    "padding" = 6,
    "updated_at" = CURRENT_TIMESTAMP;
