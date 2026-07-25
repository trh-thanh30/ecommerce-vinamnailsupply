#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.dev.yml}"
ENV_FILE="${ENV_FILE:-.env.production}"

if [ -n "${STORAGE_SOURCE_DIR:-}" ]; then
  SOURCE_DIR="$STORAGE_SOURCE_DIR"
elif [ "$COMPOSE_FILE" = "docker-compose.dev.yml" ]; then
  SOURCE_DIR="apps/api/storage"
else
  SOURCE_DIR="storage"
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: env file not found: $ENV_FILE" >&2
  exit 1
fi

if [ ! -d "$SOURCE_DIR" ]; then
  echo "ERROR: local storage directory not found: $SOURCE_DIR" >&2
  exit 1
fi

SOURCE_DIR_ABS="$(cd "$SOURCE_DIR" && pwd)"

DEPLOY_RUNTIME_ENV_FILE="$ENV_FILE" docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" run --rm --volume "$SOURCE_DIR_ABS:/source/storage:ro" --entrypoint /bin/sh minio-init -c '
set -eu

until mc alias set minio http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"; do
  sleep 2
done
mc mb --ignore-existing "minio/$MINIO_BUCKET_PUBLIC"
mc mb --ignore-existing "minio/$MINIO_BUCKET_PRIVATE"
mc mb --ignore-existing "minio/$MINIO_BUCKET_TEMP"
mc anonymous set download "minio/$MINIO_BUCKET_PUBLIC"

if [ -d /source/storage/public ]; then
  mc mirror --overwrite /source/storage/public "minio/$MINIO_BUCKET_PUBLIC"
fi

if [ -d /source/storage/private ]; then
  mc mirror --overwrite /source/storage/private "minio/$MINIO_BUCKET_PRIVATE"
fi

if [ -d /source/storage/temp ]; then
  mc mirror --overwrite /source/storage/temp "minio/$MINIO_BUCKET_TEMP"
fi

if [ -d /source/storage/imports ]; then
  mc mirror --overwrite /source/storage/imports "minio/$MINIO_BUCKET_TEMP/imports"
fi

if [ -d /source/storage/category-imports ]; then
  mc mirror --overwrite /source/storage/category-imports "minio/$MINIO_BUCKET_TEMP/category-imports"
fi

echo "Storage migration to MinIO completed."
'
