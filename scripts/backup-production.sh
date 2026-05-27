#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${ENV_FILE:-.env}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.deploy.yml}"
BACKUP_DIR="${BACKUP_DIR:-}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-}"
BACKUP_LABEL="${BACKUP_LABEL:-}"
BACKUP_TELEGRAM_ENABLED="${BACKUP_TELEGRAM_ENABLED:-}"
OPS_TELEGRAM_BOT_TOKEN="${OPS_TELEGRAM_BOT_TOKEN:-}"
OPS_TELEGRAM_CHAT_ID="${OPS_TELEGRAM_CHAT_ID:-}"
APP_NAME="${APP_NAME:-}"
NODE_ENV="${NODE_ENV:-}"

DB_BACKUP_DIR=""
LOG_FILE=""
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE=""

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
  OPS_TELEGRAM_BOT_TOKEN="${OPS_TELEGRAM_BOT_TOKEN:-$(read_env_value OPS_TELEGRAM_BOT_TOKEN)}"
  OPS_TELEGRAM_CHAT_ID="${OPS_TELEGRAM_CHAT_ID:-$(read_env_value OPS_TELEGRAM_CHAT_ID)}"
  APP_NAME="${APP_NAME:-$(read_env_value APP_NAME)}"
  NODE_ENV="${NODE_ENV:-$(read_env_value NODE_ENV)}"

  BACKUP_DIR="${BACKUP_DIR:-./backups}"
  BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
  BACKUP_TELEGRAM_ENABLED="${BACKUP_TELEGRAM_ENABLED:-true}"
  APP_NAME="${APP_NAME:-Ecommerce API}"
  NODE_ENV="${NODE_ENV:-production}"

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
  message="$2"

  if [ "$BACKUP_TELEGRAM_ENABLED" != "true" ]; then
    return 0
  fi

  if [ -z "${OPS_TELEGRAM_BOT_TOKEN:-}" ] || [ -z "${OPS_TELEGRAM_CHAT_ID:-}" ]; then
    log "Telegram notification skipped: missing OPS_TELEGRAM_BOT_TOKEN or OPS_TELEGRAM_CHAT_ID"
    return 0
  fi

  app_name="$(html_escape "${APP_NAME:-Ecommerce API}")"
  env_name="$(html_escape "${NODE_ENV:-production}")"
  escaped_message="$(html_escape "$message")"
  text="<b>Database backup ${status}</b>

<b>App:</b> <code>${app_name}</code>
<b>Environment:</b> <code>${env_name}</code>
<b>Label:</b> <code>$(html_escape "$BACKUP_LABEL")</code>
<b>Time:</b> <code>$(date -u +%Y-%m-%dT%H:%M:%SZ)</code>
<b>Result:</b> <code>${escaped_message}</code>"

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
  log "Database backup completed: $BACKUP_FILE ($size)"
}

cleanup_old_backups() {
  log "Removing database backups older than ${BACKUP_RETENTION_DAYS} day(s)"
  find "$DB_BACKUP_DIR" -name "*.dump" -type f -mtime +"$BACKUP_RETENTION_DAYS" -print -delete \
    | while IFS= read -r file; do
        log "Deleted old backup: $file"
      done
}

main() {
  load_config
  mkdir -p "$BACKUP_DIR"
  touch "$LOG_FILE"
  exec > >(tee -a "$LOG_FILE") 2>&1

  if backup_database; then
    cleanup_old_backups
    size="$(du -h "$BACKUP_FILE" | cut -f1)"
    send_telegram "SUCCESS" "Created ${BACKUP_FILE} (${size})"
  else
    send_telegram "FAILED" "Backup command failed"
    exit 1
  fi
}

main "$@"
