#!/usr/bin/env sh
set -eu

COMPOSE_FILE="${DEPLOY_COMPOSE_FILE:-docker-compose.deploy.yml}"
ENV_FILE="${DEPLOY_ENV_FILE:-.env}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/health/live}"
HEALTH_TIMEOUT_SECONDS="${HEALTH_TIMEOUT_SECONDS:-90}"

compose() {
  DEPLOY_RUNTIME_ENV_FILE="$ENV_FILE" docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

log() {
  printf '%s\n' "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"
}

env_value() {
  key="$1"
  if [ ! -f "$ENV_FILE" ]; then
    return 1
  fi

  grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- | sed 's/^"//;s/"$//'
}

require_env() {
  key="$1"
  value="$(env_value "$key" || true)"
  if [ -z "$value" ]; then
    log "Missing required env var in $ENV_FILE: $key"
    exit 1
  fi
}

require_running_container() {
  container_name="$1"
  if [ "$(docker inspect --format '{{.State.Running}}' "$container_name" 2>/dev/null || true)" != "true" ]; then
    log "Required container is not running: $container_name"
    exit 1
  fi
}

has_legacy_storage() {
  for directory in storage/public storage/private storage/temp storage/imports storage/category-imports; do
    if [ -d "$directory" ] && find "$directory" -type f -print -quit | grep -q .; then
      return 0
    fi
  done
  return 1
}

wait_for_health() {
  deadline=$(( $(date +%s) + HEALTH_TIMEOUT_SECONDS ))

  while [ "$(date +%s)" -lt "$deadline" ]; do
    if command -v curl >/dev/null 2>&1; then
      if curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null; then
        return 0
      fi
    else
      if wget -q -T 3 -O /dev/null "$HEALTH_URL"; then
        return 0
      fi
    fi

    sleep 3
  done

  return 1
}

log "Preparing persistent directories"
mkdir -p prisma-data
chown -R 1001:1001 prisma-data || true
chmod -R 775 prisma-data || true

log "Validating reverse proxy environment"
require_env TRAEFIK_CONTAINER_NAME
require_env TRAEFIK_DOCKER_NETWORK
require_env TRAEFIK_HTTPS_ENTRYPOINT
require_env TRAEFIK_CERT_RESOLVER
require_running_container "$(env_value TRAEFIK_CONTAINER_NAME)"

log "Validating MinIO environment"
require_env MINIO_ROOT_USER
require_env MINIO_ROOT_PASSWORD
require_env MINIO_ACCESS_KEY
require_env MINIO_SECRET_KEY
require_env MINIO_BUCKET_PUBLIC
require_env MINIO_BUCKET_PRIVATE
require_env MINIO_BUCKET_TEMP
require_env MINIO_PUBLIC_HOST

log "Pulling production images"
compose pull

if [ ! -f .minio-storage-migration-complete ] && has_legacy_storage; then
  log "Migrating legacy filesystem storage to MinIO"
  compose up -d minio
  ENV_FILE="$ENV_FILE" \
    COMPOSE_FILE="$COMPOSE_FILE" \
    STORAGE_SOURCE_DIR=storage \
    sh ./scripts/migrate-storage-to-minio.sh
  touch .minio-storage-migration-complete
  log "Legacy storage migration completed"
fi

log "Running Prisma migrations before recreating application containers"
compose run --rm --no-deps backend sh -lc 'DATABASE_URL="postgresql://$DB_USER:$DB_PASSWORD@db:5432/$DB_NAME?schema=${DB_SCHEMA:-public}" ./apps/api/node_modules/.bin/prisma --config apps/api/prisma.config.ts migrate deploy --schema=apps/api/prisma/schema.prisma'

log "Starting/recreating services"
if ! compose up -d --remove-orphans; then
  log "Docker Compose failed to start services"
  compose ps || true
  compose logs --tail=120 minio || true
  compose logs --tail=120 minio-init || true
  exit 1
fi

log "Waiting for backend health: $HEALTH_URL"
if ! wait_for_health; then
  log "Backend did not become healthy in ${HEALTH_TIMEOUT_SECONDS}s"
  compose ps
  compose logs --tail=120 backend
  exit 1
fi

log "Backend is healthy"
compose ps
