ALTER TABLE "customer"
ADD COLUMN "customer_tier" "customer_tier" NOT NULL DEFAULT 'MEMBER';

UPDATE "customer" c
SET "customer_tier" = u."customer_tier"
FROM "user" u
WHERE c."user_id" = u."id";

ALTER TABLE "user"
DROP COLUMN "customer_tier";
