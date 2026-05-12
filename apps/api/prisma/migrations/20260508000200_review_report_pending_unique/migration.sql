DROP INDEX IF EXISTS "review_report_review_id_reporter_user_id_key";

CREATE UNIQUE INDEX "review_report_pending_reporter_unique"
ON "review_report"("review_id", "reporter_user_id")
WHERE "status" = 'PENDING';
