#!/usr/bin/env bash
set -euo pipefail

# ZARA CRM - Automated PostgreSQL Backup & Restore Utility
# Usage:
#   ./backup-restore.sh backup [output_dir]
#   ./backup-restore.sh restore <backup_file.sql.gz>

MODE="${1:-backup}"
TARGET="${2:-./backups}"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL must be set."
  exit 1
fi

if [[ "$MODE" == "backup" ]]; then
  mkdir -p "$TARGET"
  STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
  OUT_FILE="${TARGET}/zara_crm_${STAMP}.sql.gz"
  echo "[ZARA BACKUP] Creating compressed logical backup at ${OUT_FILE}..."
  pg_dump "$DATABASE_URL" --no-owner --no-acl | gzip > "$OUT_FILE"
  echo "[ZARA BACKUP] Backup completed: ${OUT_FILE}"
elif [[ "$MODE" == "restore" ]]; then
  if [[ ! -f "$TARGET" ]]; then
    echo "ERROR: Backup file not found: $TARGET"
    exit 1
  fi
  echo "[ZARA RESTORE] Restoring ${TARGET} into DATABASE_URL..."
  gunzip -c "$TARGET" | psql "$DATABASE_URL"
  echo "[ZARA RESTORE] Restore completed."
else
  echo "Unknown mode: $MODE (expected backup|restore)"
  exit 1
fi

