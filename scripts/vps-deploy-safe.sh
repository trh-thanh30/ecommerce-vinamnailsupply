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
mkdir -p storage/public storage/private storage/temp prisma-data
chown -R 1001:1001 storage prisma-data || true
chmod -R 775 storage prisma-data || true

if [ "$(env_value STORAGE_DRIVER || true)" = "minio" ]; then
  log "Validating MinIO environment"
  require_env MINIO_ROOT_USER
  require_env MINIO_ROOT_PASSWORD
  require_env MINIO_ACCESS_KEY
  require_env MINIO_SECRET_KEY
  require_env MINIO_BUCKET_PUBLIC
  require_env MINIO_BUCKET_PRIVATE
  require_env MINIO_BUCKET_TEMP
  require_env MINIO_PUBLIC_HOST
fi

log "Pulling production images"
compose pull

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
