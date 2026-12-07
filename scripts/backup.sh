#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups

STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="backups/expenso-${STAMP}.dump"
TMP="${FILE}.tmp"

if docker compose exec -T db pg_dump -U expenso -d expenso --format=custom > "$TMP"; then
  mv "$TMP" "$FILE"
else
  rm -f "$TMP"
  echo "backup failed" >&2
  exit 1
fi

# Keep two weeks of nightly dumps.
find backups -name 'expenso-*.dump' -type f -mtime +14 -delete

echo "$(date -Is) wrote $FILE"
