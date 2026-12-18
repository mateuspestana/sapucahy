#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "${SAPUCAHY_HOME:-$HOME/sapucahy}"
base="${SAPUCAHY_BACKUPS:-$HOME/backups/sapucahy}"
mkdir -p "$base"/{daily,weekly,monthly}
exec 9>"$base/lock"
flock -n 9
stamp=$(date +%F-%H%M%S)
image=$(docker compose images -q app | head -1)
docker run --rm --network none -v sapucahy_data:/data -v "$base:/out" "$image" node backup.mjs backup "/out/.stage-$stamp"
mv "$base/.stage-$stamp" "$base/daily/$stamp"
for spec in "weekly:$(date +%G-W%V)" "monthly:$(date +%Y-%m)"; do
 target="$base/${spec%:*}/${spec#*:}"
 if [[ ! -d "$target" ]]; then
 cp -al "$base/daily/$stamp" "$target"
 fi
done
python3 ops/retain.py "$base"
echo "$stamp" > "$base/latest.tmp"
mv "$base/latest.tmp" "$base/latest"
echo "Backup $stamp OK"
