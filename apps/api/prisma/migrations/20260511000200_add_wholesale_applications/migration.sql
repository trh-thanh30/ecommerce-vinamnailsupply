CREATE TYPE "wholesale_application_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "wholesale_application" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "message" TEXT,
    "status" "wholesale_application_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "admin_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wholesale_application_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "wholesale_application_status_created_at_idx" ON "wholesale_application"("status", "created_at");
CREATE INDEX "wholesale_application_email_idx" ON "wholesale_application"("email");
CREATE INDEX "wholesale_application_business_name_idx" ON "wholesale_application"("business_name");
CREATE INDEX "wholesale_application_customer_id_idx" ON "wholesale_application"("customer_id");

ALTER TABLE "wholesale_application"
ADD CONSTRAINT "wholesale_application_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "wholesale_application"
ADD CONSTRAINT "wholesale_application_reviewed_by_id_fkey"
FOREIGN KEY ("reviewed_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
