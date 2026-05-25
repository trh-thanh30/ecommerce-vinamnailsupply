ALTER TABLE "customer"
ADD COLUMN "is_guest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "last_seen_at" TIMESTAMP(3);

UPDATE "customer"
SET "is_guest" = true
WHERE "user_id" IS NULL
  AND "username" = 'Guest'
  AND COALESCE("email", '') = '';

CREATE INDEX "customer_is_guest_last_seen_at_idx"
ON "customer"("is_guest", "last_seen_at");
