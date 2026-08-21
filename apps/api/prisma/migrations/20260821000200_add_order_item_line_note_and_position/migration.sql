ALTER TABLE "order_item"
ADD COLUMN "line_note" TEXT,
ADD COLUMN "position" INTEGER;

-- Keep inserts from the previous application version working while this
-- migration and the new application version roll through production.
CREATE OR REPLACE FUNCTION "assign_order_item_position_if_missing"()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."position" IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(NEW."order_id"::text));

    SELECT COALESCE(MAX("position"), -1) + 1
    INTO NEW."position"
    FROM "order_item"
    WHERE "order_id" = NEW."order_id";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "order_item_assign_position_if_missing"
BEFORE INSERT ON "order_item"
FOR EACH ROW
EXECUTE FUNCTION "assign_order_item_position_if_missing"();

WITH ranked_items AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "order_id"
      ORDER BY "id"
    ) - 1 AS "position"
  FROM "order_item"
)
UPDATE "order_item" AS item
SET "position" = ranked_items."position"
FROM ranked_items
WHERE item."id" = ranked_items."id";

ALTER TABLE "order_item"
ALTER COLUMN "position" SET NOT NULL;

CREATE UNIQUE INDEX "order_item_order_id_position_key"
ON "order_item"("order_id", "position");
