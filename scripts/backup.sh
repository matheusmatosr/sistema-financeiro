#!/usr/bin/env bash
# Faz pg_dump compactado do banco e mantém apenas os 7 backups mais recentes.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
KEEP=7

cd "$PROJECT_DIR"
set -a
# shellcheck disable=SC1091
. ./.env
set +a

mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/contacerta_$(date +%Y-%m-%d_%H%M%S).sql.gz"

docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner | gzip > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"
echo "Backup criado: $FILE"

# Remove os mais antigos, mantendo os $KEEP mais recentes
ls -1t "$BACKUP_DIR"/contacerta_*.sql.gz | tail -n +$((KEEP + 1)) | while read -r old; do
  rm -f -- "$old"
done
echo "Backups mantidos: $(ls -1 "$BACKUP_DIR"/contacerta_*.sql.gz | wc -l)"
