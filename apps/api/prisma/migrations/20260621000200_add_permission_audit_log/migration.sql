CREATE TABLE "permission_audit_log" (
    "id" UUID NOT NULL,
    "target_user_id" UUID,
    "actor_user_id" UUID,
    "permission_key" TEXT NOT NULL,
    "previous_value" BOOLEAN,
    "new_value" BOOLEAN,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permission_audit_log_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "permission_audit_log_target_user_id_created_at_idx"
ON "permission_audit_log"("target_user_id", "created_at");

CREATE INDEX "permission_audit_log_actor_user_id_idx"
ON "permission_audit_log"("actor_user_id");

ALTER TABLE "permission_audit_log"
ADD CONSTRAINT "permission_audit_log_target_user_id_fkey"
FOREIGN KEY ("target_user_id") REFERENCES "user"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "permission_audit_log"
ADD CONSTRAINT "permission_audit_log_actor_user_id_fkey"
FOREIGN KEY ("actor_user_id") REFERENCES "user"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
