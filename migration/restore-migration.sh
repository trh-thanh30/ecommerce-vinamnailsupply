#!/usr/bin/env bash
# Restore script for migration. Run on the new server from the project root.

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

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "Usage: ./restore-migration.sh <db_dump_file> [storage_tar_file]"
  exit 1
fi

DB_FILE="$1"
STORAGE_FILE="${2:-}"

if [ ! -f "$DB_FILE" ]; then
  echo "ERROR: database dump file '$DB_FILE' not found."
  exit 1
fi

if [ -n "$STORAGE_FILE" ] && [ ! -f "$STORAGE_FILE" ]; then
  echo "ERROR: storage archive '$STORAGE_FILE' not found."
  exit 1
fi

DB_CONTAINER="${DB_CONTAINER:-ecommerce-db}"
DB_USER="${DB_USER:-${POSTGRES_USER:-postgres}}"
DB_NAME="${DB_NAME:-${POSTGRES_DB:-app}}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.deploy.yml}"

if [ -n "${STORAGE_PATH:-}" ]; then
  HOST_STORAGE_PATH="$STORAGE_PATH"
elif [ -n "${STORAGE_ROOT_DIR:-}" ] && [ -d "$(dirname "$STORAGE_ROOT_DIR")" ]; then
  HOST_STORAGE_PATH="$STORAGE_ROOT_DIR"
else
  HOST_STORAGE_PATH="./storage"
fi

STORAGE_ROOT="$(dirname "$HOST_STORAGE_PATH")"
STORAGE_DIR_NAME="$(basename "$HOST_STORAGE_PATH")"

echo "===== 1. RESTORING DATABASE ====="
echo "Container: $DB_CONTAINER"
echo "Database: $DB_NAME"

if ! docker exec "$DB_CONTAINER" pg_isready -U "$DB_USER" >/dev/null 2>&1; then
  echo "ERROR: database container is not ready."
  exit 1
fi

if [ -f "$COMPOSE_FILE" ]; then
  echo "Stopping backend and worker before restore..."
  docker compose -f "$COMPOSE_FILE" stop backend worker >/dev/null 2>&1 || true
fi

docker cp "$DB_FILE" "$DB_CONTAINER:/tmp/db_restore.dump"

echo "Resetting database..."
docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();" >/dev/null
docker exec "$DB_CONTAINER" dropdb -U "$DB_USER" --if-exists "$DB_NAME"
docker exec "$DB_CONTAINER" createdb -U "$DB_USER" -O "$DB_USER" "$DB_NAME"

echo "Restoring dump..."
docker exec "$DB_CONTAINER" pg_restore -U "$DB_USER" -d "$DB_NAME" --no-owner --no-privileges /tmp/db_restore.dump
docker exec "$DB_CONTAINER" rm -f /tmp/db_restore.dump
echo "Database restored successfully."

echo "===== 2. RESTORING STORAGE ====="
if [ -n "$STORAGE_FILE" ]; then
  mkdir -p "$STORAGE_ROOT"
  tar -xzf "$STORAGE_FILE" -C "$STORAGE_ROOT" --no-same-owner --touch
  chmod -R 777 "$STORAGE_ROOT/$STORAGE_DIR_NAME"
  echo "Storage restored to: $STORAGE_ROOT/$STORAGE_DIR_NAME"
else
  echo "No storage archive provided. Skipping storage restore."
fi

echo "===== 3. RESTART SERVICES ====="
if [ -f "$COMPOSE_FILE" ]; then
  docker compose -f "$COMPOSE_FILE" up -d backend worker
else
  echo "Compose file '$COMPOSE_FILE' not found. Restart backend manually."
fi

echo "Migration completed."
