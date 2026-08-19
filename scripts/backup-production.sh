#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-.env}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.deploy.yml}"
BACKUP_DIR="${BACKUP_DIR:-}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-}"
BACKUP_LABEL="${BACKUP_LABEL:-}"
BACKUP_TELEGRAM_ENABLED="${BACKUP_TELEGRAM_ENABLED:-}"
BACKUP_ASSETS_ENABLED="${BACKUP_ASSETS_ENABLED:-}"
BACKUP_ASSETS_REMOTE="${BACKUP_ASSETS_REMOTE:-}"
BACKUP_ASSETS_BUCKETS="${BACKUP_ASSETS_BUCKETS:-}"
BACKUP_ASSETS_RETENTION_DAYS="${BACKUP_ASSETS_RETENTION_DAYS:-}"
BACKUP_MINIO_ENDPOINT="${BACKUP_MINIO_ENDPOINT:-}"
OPS_TELEGRAM_BOT_TOKEN="${OPS_TELEGRAM_BOT_TOKEN:-}"
OPS_TELEGRAM_CHAT_ID="${OPS_TELEGRAM_CHAT_ID:-}"
APP_NAME="${APP_NAME:-}"
NODE_ENV="${NODE_ENV:-}"
MINIO_ROOT_USER="${MINIO_ROOT_USER:-}"
MINIO_ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:-}"
MINIO_PUBLIC_HOST="${MINIO_PUBLIC_HOST:-}"
MINIO_BUCKET_PUBLIC="${MINIO_BUCKET_PUBLIC:-}"
MINIO_BUCKET_PRIVATE="${MINIO_BUCKET_PRIVATE:-}"

DB_BACKUP_DIR=""
LOG_FILE=""
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE=""
ASSET_BACKUP_SUMMARY="Assets: skipped"
DB_BACKUP_SIZE=""
ASSET_BACKUP_STATUS="SKIPPED"
ASSET_BUCKET_COUNT="0"
ASSET_SYNCED_BUCKETS="-"
ASSET_REMOTE_CURRENT="-"
ASSET_HISTORY_ROOT="-"

log() {
  printf '%s\n' "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"
}

read_env_value() {
  key="$1"
  awk -v key="$key" '
    BEGIN { FS = "=" }
    /^[[:space:]]*#/ || /^[[:space:]]*$/ { next }
    {
      line = $0
      sub(/^[[:space:]]*export[[:space:]]+/, "", line)
      eq = index(line, "=")
      if (eq == 0) next
      name = substr(line, 1, eq - 1)
      value = substr(line, eq + 1)
      gsub(/^[[:space:]]+|[[:space:]]+$/, "", name)
      if (name != key) next
      gsub(/^[[:space:]]+|[[:space:]]+$/, "", value)
      if ((substr(value, 1, 1) == "\"" && substr(value, length(value), 1) == "\"") ||
          (substr(value, 1, 1) == "'\''" && substr(value, length(value), 1) == "'\''")) {
        value = substr(value, 2, length(value) - 2)
      }
      print value
      exit
    }
  ' "$ENV_FILE"
}

load_config() {
  if [ ! -f "$ENV_FILE" ]; then
    log "ERROR: env file not found: $ENV_FILE"
    exit 1
  fi

  BACKUP_DIR="${BACKUP_DIR:-$(read_env_value BACKUP_DIR)}"
  BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-$(read_env_value BACKUP_RETENTION_DAYS)}"
  BACKUP_LABEL="${BACKUP_LABEL:-daily}"
  BACKUP_TELEGRAM_ENABLED="${BACKUP_TELEGRAM_ENABLED:-$(read_env_value BACKUP_TELEGRAM_ENABLED)}"
  BACKUP_ASSETS_ENABLED="${BACKUP_ASSETS_ENABLED:-$(read_env_value BACKUP_ASSETS_ENABLED)}"
  BACKUP_ASSETS_REMOTE="${BACKUP_ASSETS_REMOTE:-$(read_env_value BACKUP_ASSETS_REMOTE)}"
  BACKUP_ASSETS_BUCKETS="${BACKUP_ASSETS_BUCKETS:-$(read_env_value BACKUP_ASSETS_BUCKETS)}"
  BACKUP_ASSETS_RETENTION_DAYS="${BACKUP_ASSETS_RETENTION_DAYS:-$(read_env_value BACKUP_ASSETS_RETENTION_DAYS)}"
  BACKUP_MINIO_ENDPOINT="${BACKUP_MINIO_ENDPOINT:-$(read_env_value BACKUP_MINIO_ENDPOINT)}"
  OPS_TELEGRAM_BOT_TOKEN="${OPS_TELEGRAM_BOT_TOKEN:-$(read_env_value OPS_TELEGRAM_BOT_TOKEN)}"
  OPS_TELEGRAM_CHAT_ID="${OPS_TELEGRAM_CHAT_ID:-$(read_env_value OPS_TELEGRAM_CHAT_ID)}"
  APP_NAME="${APP_NAME:-$(read_env_value APP_NAME)}"
  NODE_ENV="${NODE_ENV:-$(read_env_value NODE_ENV)}"
  MINIO_ROOT_USER="${MINIO_ROOT_USER:-$(read_env_value MINIO_ROOT_USER)}"
  MINIO_ROOT_PASSWORD="${MINIO_ROOT_PASSWORD:-$(read_env_value MINIO_ROOT_PASSWORD)}"
  MINIO_PUBLIC_HOST="${MINIO_PUBLIC_HOST:-$(read_env_value MINIO_PUBLIC_HOST)}"
  MINIO_BUCKET_PUBLIC="${MINIO_BUCKET_PUBLIC:-$(read_env_value MINIO_BUCKET_PUBLIC)}"
  MINIO_BUCKET_PRIVATE="${MINIO_BUCKET_PRIVATE:-$(read_env_value MINIO_BUCKET_PRIVATE)}"

  BACKUP_DIR="${BACKUP_DIR:-./backups}"
  BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
  BACKUP_TELEGRAM_ENABLED="${BACKUP_TELEGRAM_ENABLED:-true}"
  BACKUP_ASSETS_ENABLED="${BACKUP_ASSETS_ENABLED:-false}"
  BACKUP_ASSETS_RETENTION_DAYS="${BACKUP_ASSETS_RETENTION_DAYS:-3}"
  APP_NAME="${APP_NAME:-Ecommerce API}"
  NODE_ENV="${NODE_ENV:-production}"
  # Backups run on the VPS, so use MinIO's loopback-only API port instead of
  # routing S3 traffic through the public reverse proxy.
  BACKUP_MINIO_ENDPOINT="${BACKUP_MINIO_ENDPOINT:-http://127.0.0.1:9000}"
  if [ -z "$BACKUP_ASSETS_BUCKETS" ]; then
    BACKUP_ASSETS_BUCKETS="${MINIO_BUCKET_PUBLIC:-} ${MINIO_BUCKET_PRIVATE:-}"
  fi

  DB_BACKUP_DIR="$BACKUP_DIR/db"
  LOG_FILE="$BACKUP_DIR/backup.log"
  BACKUP_FILE="$DB_BACKUP_DIR/${BACKUP_LABEL}_${TIMESTAMP}.dump"
}

html_escape() {
  printf '%s' "$1" \
    | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g; s/"/\&quot;/g'
}

send_telegram() {
  status="$1"
  body="$2"

  if [ "$BACKUP_TELEGRAM_ENABLED" != "true" ]; then
    return 0
  fi

  if [ -z "${OPS_TELEGRAM_BOT_TOKEN:-}" ] || [ -z "${OPS_TELEGRAM_CHAT_ID:-}" ]; then
    log "Telegram notification skipped: missing OPS_TELEGRAM_BOT_TOKEN or OPS_TELEGRAM_CHAT_ID"
    return 0
  fi

  app_name="$(html_escape "${APP_NAME:-Ecommerce API}")"
  env_name="$(html_escape "${NODE_ENV:-production}")"
  text="<b>Production Backup: ${status}</b>

<b>App:</b> <code>${app_name}</code>
<b>Environment:</b> <code>${env_name}</code>
<b>Label:</b> <code>$(html_escape "$BACKUP_LABEL")</code>
<b>Time:</b> <code>$(date -u +%Y-%m-%dT%H:%M:%SZ)</code>

${body}"

  if command -v curl >/dev/null 2>&1; then
    curl -fsS -X POST "https://api.telegram.org/bot${OPS_TELEGRAM_BOT_TOKEN}/sendMessage" \
      -d "chat_id=${OPS_TELEGRAM_CHAT_ID}" \
      -d "parse_mode=HTML" \
      -d "disable_web_page_preview=true" \
      --data-urlencode "text=${text}" >/dev/null || log "WARNING: Telegram notification failed"
    return 0
  fi

  if command -v wget >/dev/null 2>&1; then
    wget -q -O /dev/null \
      --post-data="chat_id=${OPS_TELEGRAM_CHAT_ID}&parse_mode=HTML&disable_web_page_preview=true&text=${text}" \
      "https://api.telegram.org/bot${OPS_TELEGRAM_BOT_TOKEN}/sendMessage" || log "WARNING: Telegram notification failed"
    return 0
  fi

  log "Telegram notification skipped: curl/wget not available"
}

build_success_message() {
  cat <<EOF
<b>Database</b>
Status: <b>OK</b>
File: <code>$(html_escape "$BACKUP_FILE")</code>
Size: <code>$(html_escape "$DB_BACKUP_SIZE")</code>
Local retention: <code>$(html_escape "$BACKUP_RETENTION_DAYS") day(s)</code>

<b>Assets / MinIO</b>
Status: <b>$(html_escape "$ASSET_BACKUP_STATUS")</b>
Buckets: <code>$(html_escape "$ASSET_SYNCED_BUCKETS")</code>
Bucket count: <code>$(html_escape "$ASSET_BUCKET_COUNT")</code>
Current mirror: <code>$(html_escape "$ASSET_REMOTE_CURRENT")</code>
Old versions: <code>$(html_escape "$ASSET_HISTORY_ROOT")</code>
Old retention: <code>$(html_escape "$BACKUP_ASSETS_RETENTION_DAYS") day(s)</code>

<b>Log</b>
File: <code>$(html_escape "$LOG_FILE")</code>
EOF
}

build_failure_message() {
  reason="$1"
  cat <<EOF
<b>Result</b>
Status: <b>FAILED</b>
Reason: <code>$(html_escape "$reason")</code>

<b>Last known state</b>
Database file: <code>$(html_escape "${BACKUP_FILE:-unknown}")</code>
Assets: <code>$(html_escape "$ASSET_BACKUP_SUMMARY")</code>

<b>Debug</b>
Check log: <code>$(html_escape "$LOG_FILE")</code>
EOF
}

build_assets_success_message() {
  cat <<EOF
<b>Assets / MinIO</b>
Status: <b>$(html_escape "$ASSET_BACKUP_STATUS")</b>
Buckets: <code>$(html_escape "$ASSET_SYNCED_BUCKETS")</code>
Bucket count: <code>$(html_escape "$ASSET_BUCKET_COUNT")</code>
Current mirror: <code>$(html_escape "$ASSET_REMOTE_CURRENT")</code>
Old versions: <code>$(html_escape "$ASSET_HISTORY_ROOT")</code>
Old retention: <code>$(html_escape "$BACKUP_ASSETS_RETENTION_DAYS") day(s)</code>

<b>Log</b>
File: <code>$(html_escape "$LOG_FILE")</code>
EOF
}

build_assets_failure_message() {
  reason="$1"
  cat <<EOF
<b>Assets / MinIO</b>
Status: <b>FAILED</b>
Reason: <code>$(html_escape "$reason")</code>
Last known state: <code>$(html_escape "$ASSET_BACKUP_SUMMARY")</code>

<b>Debug</b>
Check log: <code>$(html_escape "$LOG_FILE")</code>
EOF
}

compose() {
  DEPLOY_RUNTIME_ENV_FILE="$ENV_FILE" docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

backup_database() {
  mkdir -p "$DB_BACKUP_DIR"

  log "Starting database backup: $BACKUP_FILE"
  if ! compose exec -T db sh -lc 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$BACKUP_FILE"; then
    rm -f "$BACKUP_FILE"
    log "ERROR: pg_dump failed"
    return 1
  fi

  if [ ! -s "$BACKUP_FILE" ]; then
    rm -f "$BACKUP_FILE"
    log "ERROR: backup file is empty"
    return 1
  fi

  log "Verifying database backup"
  if ! compose exec -T db sh -lc 'pg_restore --list' < "$BACKUP_FILE" >/dev/null; then
    log "ERROR: backup verification failed"
    return 1
  fi

  size="$(du -h "$BACKUP_FILE" | cut -f1)"
  DB_BACKUP_SIZE="$size"
  log "Database backup completed: $BACKUP_FILE ($size)"
}

backup_minio_assets_to_drive() {
  if [ "$BACKUP_ASSETS_ENABLED" != "true" ]; then
    log "Asset backup skipped: BACKUP_ASSETS_ENABLED is not true"
    ASSET_BACKUP_SUMMARY="Assets: skipped"
    ASSET_BACKUP_STATUS="SKIPPED"
    return 0
  fi

  if ! command -v rclone >/dev/null 2>&1; then
    log "ERROR: rclone is required for asset backup but was not found"
    return 1
  fi

  if [ -z "$BACKUP_ASSETS_REMOTE" ]; then
    log "ERROR: BACKUP_ASSETS_REMOTE is required when asset backup is enabled"
    return 1
  fi

  if [ -z "$MINIO_ROOT_USER" ] || [ -z "$MINIO_ROOT_PASSWORD" ]; then
    log "ERROR: MINIO_ROOT_USER and MINIO_ROOT_PASSWORD are required for asset backup"
    return 1
  fi

  bucket_count=0
  synced_buckets=""
  remote_root="${BACKUP_ASSETS_REMOTE%/}"
  old_root="${remote_root}/old"
  ASSET_REMOTE_CURRENT="${remote_root}/current"
  ASSET_HISTORY_ROOT="$old_root"

  log "Starting MinIO asset backup to: ${ASSET_REMOTE_CURRENT}"

  for bucket in $(printf '%s' "$BACKUP_ASSETS_BUCKETS" | tr ',' ' '); do
    if [ -z "$bucket" ]; then
      continue
    fi

    destination="${remote_root}/current/${bucket}"
    backup_dir="${old_root}/${bucket}/${TIMESTAMP}"
    log "Syncing MinIO bucket '${bucket}' to '${destination}'"
    if ! env \
      RCLONE_CONFIG_BACKUPMINIO_TYPE=s3 \
      RCLONE_CONFIG_BACKUPMINIO_PROVIDER=Minio \
      RCLONE_CONFIG_BACKUPMINIO_ENDPOINT="$BACKUP_MINIO_ENDPOINT" \
      RCLONE_CONFIG_BACKUPMINIO_ACCESS_KEY_ID="$MINIO_ROOT_USER" \
      RCLONE_CONFIG_BACKUPMINIO_SECRET_ACCESS_KEY="$MINIO_ROOT_PASSWORD" \
      rclone sync "backupminio:${bucket}" "$destination" \
        --backup-dir "$backup_dir" \
        --fast-list \
        --create-empty-src-dirs \
        --checkers 4 \
        --transfers 2 \
        --tpslimit 8 \
        --tpslimit-burst 1 \
        --stats=30s \
        --stats-log-level NOTICE \
        --log-level INFO; then
      log "ERROR: asset backup failed for bucket '${bucket}'"
      return 1
    fi

    bucket_count=$((bucket_count + 1))
    synced_buckets="${synced_buckets}${synced_buckets:+, }${bucket}"
  done

  if [ "$bucket_count" -eq 0 ]; then
    log "Asset backup skipped: no MinIO buckets configured"
    ASSET_BACKUP_SUMMARY="Assets: skipped, no buckets configured"
    ASSET_BACKUP_STATUS="SKIPPED"
    return 0
  fi

  log "Removing old asset history older than ${BACKUP_ASSETS_RETENTION_DAYS} day(s)"
  if ! rclone mkdir "$old_root"; then
    log "ERROR: could not create asset history root"
    return 1
  fi
  if ! rclone delete "$old_root" --min-age "${BACKUP_ASSETS_RETENTION_DAYS}d"; then
    log "ERROR: asset history cleanup failed"
    return 1
  fi
  if ! rclone rmdirs "$old_root" --leave-root; then
    log "ERROR: empty asset history directory cleanup failed"
    return 1
  fi

  ASSET_BACKUP_SUMMARY="Assets: synced ${bucket_count} bucket(s): ${synced_buckets}; old versions retained ${BACKUP_ASSETS_RETENTION_DAYS} day(s)"
  ASSET_BACKUP_STATUS="OK"
  ASSET_BUCKET_COUNT="$bucket_count"
  ASSET_SYNCED_BUCKETS="$synced_buckets"
  log "MinIO asset backup completed: ${ASSET_BACKUP_SUMMARY}"
}

cleanup_old_backups() {
  log "Removing database backups older than ${BACKUP_RETENTION_DAYS} day(s)"
  find "$DB_BACKUP_DIR" -name "*.dump" -type f -mtime +"$BACKUP_RETENTION_DAYS" -print -delete \
    | while IFS= read -r file; do
        log "Deleted old backup: $file"
      done
}

main() {
  mode="${1:-all}"
  load_config
  mkdir -p "$BACKUP_DIR"
  touch "$LOG_FILE"
  exec > >(tee -a "$LOG_FILE") 2>&1

  case "$mode" in
    all)
      if backup_database && backup_minio_assets_to_drive; then
        cleanup_old_backups
        send_telegram "SUCCESS" "$(build_success_message)"
      else
        send_telegram "FAILED" "$(build_failure_message "Backup command failed")"
        exit 1
      fi
      ;;
    assets-only)
      BACKUP_ASSETS_ENABLED=true
      if backup_minio_assets_to_drive; then
        send_telegram "SUCCESS" "$(build_assets_success_message)"
      else
        send_telegram "FAILED" "$(build_assets_failure_message "Asset backup command failed")"
        exit 1
      fi
      ;;
    *)
      log "ERROR: unsupported backup mode: $mode"
      log "Usage: $0 [all|assets-only]"
      exit 2
      ;;
  esac
}

main "$@"
