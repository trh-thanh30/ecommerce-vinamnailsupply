CREATE TABLE "import_session" (
    "id" VARCHAR(255) NOT NULL,
    "type" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "raw_file_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "headers" JSONB NOT NULL,
    "mapping" JSONB NOT NULL,
    "rows" JSONB NOT NULL,
    "items" JSONB NOT NULL,
    "summary" JSONB NOT NULL,
    "commit_options" JSONB,
    "commit_result" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "import_session_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "import_session_type_idx" ON "import_session"("type");

INSERT INTO "import_session" (
    "id",
    "type",
    "file_name",
    "raw_file_name",
    "status",
    "progress",
    "error",
    "headers",
    "mapping",
    "rows",
    "items",
    "summary",
    "commit_options",
    "commit_result",
    "created_at",
    "updated_at"
)
SELECT
    "id",
    'product',
    "file_name",
    "raw_file_name",
    "status",
    "progress",
    "error",
    "headers",
    "mapping",
    "rows",
    "items",
    "summary",
    "commit_options",
    "commit_result",
    "created_at",
    "updated_at"
FROM "product_import_session";

DROP TABLE "product_import_session";
