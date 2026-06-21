CREATE TABLE "user_permission" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "permission_key" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_permission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_permission_user_id_permission_key_key"
ON "user_permission"("user_id", "permission_key");

CREATE INDEX "user_permission_user_id_idx"
ON "user_permission"("user_id");

ALTER TABLE "user_permission"
ADD CONSTRAINT "user_permission_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
