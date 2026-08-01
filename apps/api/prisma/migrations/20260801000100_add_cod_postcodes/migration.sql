-- CreateTable
CREATE TABLE "cod_postcode" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "postcode_pattern" TEXT NOT NULL,
    "display_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cod_postcode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cod_postcode_postcode_pattern_key" ON "cod_postcode"("postcode_pattern");

-- CreateIndex
CREATE INDEX "cod_postcode_is_active_idx" ON "cod_postcode"("is_active");

-- Preserve the requested Liverpool-area COD behaviour on rollout.
INSERT INTO "cod_postcode" ("postcode_pattern", "display_name")
VALUES ('L', 'Liverpool postcode area');
