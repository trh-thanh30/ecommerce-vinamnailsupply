CREATE TYPE "order_source" AS ENUM ('CLIENT', 'ADMIN');

ALTER TABLE "order"
  ADD COLUMN "source" "order_source" NOT NULL DEFAULT 'CLIENT',
  ADD COLUMN "created_by_id" UUID;

ALTER TABLE "order"
  ADD CONSTRAINT "order_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "user"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "order_source_idx" ON "order"("source");
CREATE INDEX "order_created_by_id_idx" ON "order"("created_by_id");

DROP TABLE IF EXISTS "manual_order_item";
DROP TABLE IF EXISTS "manual_order";
DROP TYPE IF EXISTS "manual_order_status";
