#!/usr/bin/env bash
# Copies the newest daily database backup from the EC2 server to this Mac and
# proves it restores, so losing the server does not lose the data.
# Backups hold real account data: they go to a private folder outside the
# iCloud-synced Desktop and are never committed.
# Usage: bash infra/ec2/pull-backup.sh   (needs `ssh magam-dev` and local PostgreSQL 18)
set -euo pipefail

HOST=${HOST:-magam-dev}
DEST=${DEST:-$HOME/magam-hankan-backups}
KEEP=${KEEP:-8}
PG=${PG:-/opt/homebrew/opt/postgresql@18/bin}

mkdir -p "$DEST" && chmod 700 "$DEST"
# The backup directory is root-only, so the glob must expand under sudo.
latest=$(ssh "$HOST" "sudo sh -c 'ls -1t /var/backups/magam-hankan/*.dump | head -1'")
[ -n "$latest" ] || { echo "no backup found on $HOST" >&2; exit 1; }
name=$(basename "$latest")

if [ -s "$DEST/$name" ]; then
  echo "already copied: $name"
else
  ssh "$HOST" "sudo cat '$latest'" > "$DEST/$name.part"
  mv "$DEST/$name.part" "$DEST/$name"
  chmod 600 "$DEST/$name"
  echo "copied: $name ($(du -h "$DEST/$name" | cut -f1))"
fi

# Restore into a throwaway local database and count rows.
check=magam_restore_check_$$
"$PG/createdb" "$check"
trap '"$PG/dropdb" --if-exists "$check"' EXIT
"$PG/pg_restore" --no-owner --no-acl --exit-on-error -d "$check" "$DEST/$name"
"$PG/psql" -qAt -d "$check" -c \
  "SELECT 'restored: users ' || (SELECT count(*) FROM users) || ', assignments ' || (SELECT count(*) FROM assignments) || ', subtasks ' || (SELECT count(*) FROM subtasks)"

# Keep the newest $KEEP copies.
ls -1t "$DEST"/*.dump | tail -n +$((KEEP + 1)) | while read -r old; do rm -f "$old" && echo "pruned: $(basename "$old")"; done
