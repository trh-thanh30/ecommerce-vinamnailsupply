CREATE TYPE "review_report_reason" AS ENUM ('SPAM', 'OFFENSIVE', 'FAKE', 'IRRELEVANT', 'OTHER');

CREATE TYPE "review_report_status" AS ENUM ('PENDING', 'RESOLVED', 'REJECTED');

CREATE TABLE "review_report" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "reporter_user_id" UUID NOT NULL,
    "reason" "review_report_reason" NOT NULL,
    "description" TEXT,
    "status" "review_report_status" NOT NULL DEFAULT 'PENDING',
    "resolved_by_id" UUID,
    "resolved_at" TIMESTAMP(3),
    "resolution_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "review_report_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "review_report_review_id_reporter_user_id_key" ON "review_report"("review_id", "reporter_user_id");

CREATE INDEX "review_report_review_id_idx" ON "review_report"("review_id");

CREATE INDEX "review_report_reporter_user_id_idx" ON "review_report"("reporter_user_id");

CREATE INDEX "review_report_status_idx" ON "review_report"("status");

CREATE INDEX "review_report_reason_idx" ON "review_report"("reason");

CREATE INDEX "review_report_created_at_idx" ON "review_report"("created_at");

ALTER TABLE "review_report" ADD CONSTRAINT "review_report_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "review_report" ADD CONSTRAINT "review_report_reporter_user_id_fkey" FOREIGN KEY ("reporter_user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "review_report" ADD CONSTRAINT "review_report_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
