#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="${1:-$root/backups}/$(date +%Y-%m-%d_%H%M%S)"
umask 077
mkdir -p "$target"
cd "$root"

for database in store auth; do
  docker compose exec -T postgres pg_dump -U postgres -Fc "$database" > "$target/$database.dump"
done
if [ -d backend/uploads ]; then
  tar -czf "$target/uploads.tar.gz" -C backend uploads
fi

echo "$target"
