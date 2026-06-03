-- CreateTable
CREATE TABLE "product_import_session" (
    "id" VARCHAR(255) NOT NULL,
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

    CONSTRAINT "product_import_session_pkey" PRIMARY KEY ("id")
);
