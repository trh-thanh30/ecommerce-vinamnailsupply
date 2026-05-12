CREATE TEMP TABLE "_review_dedupe_products" AS
SELECT DISTINCT product_id
FROM (
  SELECT
    product_id,
    COUNT(*) OVER (PARTITION BY customer_id, product_id) AS duplicate_count
  FROM "review"
) duplicate_reviews
WHERE duplicate_count > 1;

WITH ranked_reviews AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY customer_id, product_id
      ORDER BY updated_at DESC, created_at DESC, id DESC
    ) AS review_rank
  FROM "review"
)
DELETE FROM "review"
WHERE id IN (
  SELECT id
  FROM ranked_reviews
  WHERE review_rank > 1
);

UPDATE "product" product
SET
  avg_rating = COALESCE((
    SELECT AVG(review.rating)::float
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true
  ), 0),
  review_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true
  ),
  rating_1_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true AND review.rating = 1
  ),
  rating_2_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true AND review.rating = 2
  ),
  rating_3_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true AND review.rating = 3
  ),
  rating_4_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true AND review.rating = 4
  ),
  rating_5_count = (
    SELECT COUNT(*)::int
    FROM "review" review
    WHERE review.product_id = product.id AND review.is_approved = true AND review.rating = 5
  )
WHERE product.id IN (
  SELECT product_id
  FROM "_review_dedupe_products"
);

DROP TABLE "_review_dedupe_products";

CREATE UNIQUE INDEX "review_customer_id_product_id_key" ON "review"("customer_id", "product_id");
