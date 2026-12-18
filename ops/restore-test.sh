#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "${SAPUCAHY_HOME:-$HOME/sapucahy}"
base="${SAPUCAHY_BACKUPS:-$HOME/backups/sapucahy}"
src=${1:-"$base/daily/$(cat "$base/latest")"}
dest=$(mktemp -d "$HOME/sapucahy-restore-XXXXXXXX")
cp -a "$src/." "$dest/"
image=$(docker compose images -q app | head -1)
docker run --rm --network none -v "$dest:/restore" "$image" node backup.mjs verify /restore
echo "$dest"
