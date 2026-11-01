-- Repoint approved guest applications at an existing registered account with
-- the same email. Older submissions can reference an anonymous guest profile
-- even though the applicant later created an account.
UPDATE "wholesale_application" AS application
SET "customer_id" = (
  SELECT customer."id"
  FROM "customer" AS customer
  WHERE customer."user_id" IS NOT NULL
    AND LOWER(BTRIM(customer."email")) = LOWER(BTRIM(application."email"))
  ORDER BY customer."created_at" ASC
  LIMIT 1
)
WHERE application."status" = 'APPROVED'
  AND EXISTS (
    SELECT 1
    FROM "customer" AS registered_customer
    WHERE registered_customer."user_id" IS NOT NULL
      AND LOWER(BTRIM(registered_customer."email")) =
        LOWER(BTRIM(application."email"))
  )
  AND (
    application."customer_id" IS NULL
    OR EXISTS (
      SELECT 1
      FROM "customer" AS linked_customer
      WHERE linked_customer."id" = application."customer_id"
        AND linked_customer."user_id" IS NULL
    )
  );

-- Create a customer profile for approved applications that were submitted
-- without an authenticated customer and still have no matching profile.
INSERT INTO "customer" (
  "id",
  "username",
  "email",
  "phone",
  "customer_tier",
  "is_guest",
  "created_at",
  "updated_at"
)
SELECT
  gen_random_uuid(),
  approved."full_name",
  approved."email",
  NULLIF(BTRIM(approved."phone"), ''),
  'WHOLESALE'::"customer_tier",
  false,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT ON (LOWER(BTRIM(application."email")))
    application."full_name",
    LOWER(BTRIM(application."email")) AS "email",
    application."phone",
    application."created_at"
  FROM "wholesale_application" AS application
  WHERE application."status" = 'APPROVED'
    AND application."customer_id" IS NULL
    AND NOT EXISTS (
      SELECT 1
      FROM "customer" AS customer
      WHERE LOWER(BTRIM(customer."email")) = LOWER(BTRIM(application."email"))
    )
  ORDER BY
    LOWER(BTRIM(application."email")),
    application."created_at" ASC
) AS approved;

-- Link every previously unlinked approved application to the best matching
-- profile. Prefer a profile that already belongs to a registered user.
UPDATE "wholesale_application" AS application
SET "customer_id" = (
  SELECT customer."id"
  FROM "customer" AS customer
  WHERE LOWER(BTRIM(customer."email")) = LOWER(BTRIM(application."email"))
  ORDER BY
    (customer."user_id" IS NOT NULL) DESC,
    customer."created_at" ASC
  LIMIT 1
)
WHERE application."status" = 'APPROVED'
  AND application."customer_id" IS NULL;

-- Repair the actual pricing tier for all customers referenced by an approved
-- application, including applications approved before this fix was deployed.
UPDATE "customer" AS customer
SET
  "customer_tier" = 'WHOLESALE'::"customer_tier",
  "updated_at" = CURRENT_TIMESTAMP
WHERE EXISTS (
  SELECT 1
  FROM "wholesale_application" AS application
  WHERE application."status" = 'APPROVED'
    AND application."customer_id" = customer."id"
);
