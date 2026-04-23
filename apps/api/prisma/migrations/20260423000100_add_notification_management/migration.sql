-- CreateEnum
CREATE TYPE "notification_source" AS ENUM ('ADMIN', 'SYSTEM');

-- CreateEnum
CREATE TYPE "notification_scope" AS ENUM ('ALL', 'ROLE', 'USER');

-- CreateEnum
CREATE TYPE "notification_delivery_status" AS ENUM ('SCHEDULED', 'SENT');

-- CreateEnum
CREATE TYPE "notification_read_status" AS ENUM ('UNREAD', 'READ');

-- CreateTable
CREATE TABLE "notification" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "source" "notification_source" NOT NULL DEFAULT 'SYSTEM',
    "scope" "notification_scope" NOT NULL,
    "delivery_status" "notification_delivery_status" NOT NULL DEFAULT 'SENT',
    "metadata" JSONB,
    "scheduled_at" TIMESTAMP(3),
    "sent_at" TIMESTAMP(3),
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_recipient" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "notification_read_status" NOT NULL DEFAULT 'UNREAD',
    "read_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_recipient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notification_type_idx" ON "notification"("type");

-- CreateIndex
CREATE INDEX "notification_source_idx" ON "notification"("source");

-- CreateIndex
CREATE INDEX "notification_scope_idx" ON "notification"("scope");

-- CreateIndex
CREATE INDEX "notification_delivery_status_scheduled_at_idx" ON "notification"("delivery_status", "scheduled_at");

-- CreateIndex
CREATE INDEX "notification_created_at_idx" ON "notification"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_recipient_notification_id_user_id_key" ON "notification_recipient"("notification_id", "user_id");

-- CreateIndex
CREATE INDEX "notification_recipient_user_id_status_created_at_idx" ON "notification_recipient"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "notification_recipient_notification_id_idx" ON "notification_recipient"("notification_id");

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipient" ADD CONSTRAINT "notification_recipient_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_recipient" ADD CONSTRAINT "notification_recipient_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
