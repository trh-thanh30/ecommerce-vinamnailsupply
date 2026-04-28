#!/usr/bin/env bash
# Backup script for migration. Run on the old server from the project root.

set -euo pipefail

ENV_FILE="${ENV_FILE:-.env}"
if [ ! -f "$ENV_FILE" ] && [ -f ".env.production" ]; then
  ENV_FILE=".env.production"
fi

if [ -f "$ENV_FILE" ]; then
  echo "Loading configuration from $ENV_FILE..."
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
else
  echo "ERROR: env file not found. Expected .env or .env.production in project root."
  exit 1
fi

DB_CONTAINER="${DB_CONTAINER:-ecommerce-db}"
DB_USER="${DB_USER:-${POSTGRES_USER:-postgres}}"
DB_NAME="${DB_NAME:-${POSTGRES_DB:-app}}"

if [ -n "${STORAGE_PATH:-}" ]; then
  HOST_STORAGE_PATH="$STORAGE_PATH"
elif [ -n "${STORAGE_ROOT_DIR:-}" ] && [ -d "$STORAGE_ROOT_DIR" ]; then
  HOST_STORAGE_PATH="$STORAGE_ROOT_DIR"
else
  HOST_STORAGE_PATH="./storage"
fi

OUTPUT_DIR="${OUTPUT_DIR:-./migration_output}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

mkdir -p "$OUTPUT_DIR"

echo "===== 1. DUMPING DATABASE ====="
echo "Container: $DB_CONTAINER"
echo "Database: $DB_NAME"

if docker exec "$DB_CONTAINER" pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then
  docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc > "$OUTPUT_DIR/db_$TIMESTAMP.dump"
  echo "Database dump saved to: $OUTPUT_DIR/db_$TIMESTAMP.dump"
else
  echo "ERROR: database container is not ready or accessible."
  exit 1
fi

echo "===== 2. COMPRESSING STORAGE ====="
if [ -d "$HOST_STORAGE_PATH" ]; then
  FILE_COUNT="$(find "$HOST_STORAGE_PATH" -type f | wc -l | tr -d ' ')"
  DIR_SIZE="$(du -sh "$HOST_STORAGE_PATH" | cut -f1)"

  echo "Storage path: $HOST_STORAGE_PATH"
  echo "Total files: $FILE_COUNT"
  echo "Total size: $DIR_SIZE"

  tar -czf "$OUTPUT_DIR/storage_$TIMESTAMP.tar.gz" \
    -C "$(dirname "$HOST_STORAGE_PATH")" \
    "$(basename "$HOST_STORAGE_PATH")"

  ARCHIVE_SIZE="$(du -sh "$OUTPUT_DIR/storage_$TIMESTAMP.tar.gz" | cut -f1)"
  echo "Storage backup saved to: $OUTPUT_DIR/storage_$TIMESTAMP.tar.gz ($ARCHIVE_SIZE)"
else
  echo "WARNING: storage path '$HOST_STORAGE_PATH' not found. Skipping storage backup."
fi

echo "===== 3. DONE ====="
echo "Backup files are located in: $OUTPUT_DIR"
echo "Transfer this folder to the new server before running restore-migration.sh."
