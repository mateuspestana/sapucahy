#!/usr/bin/env bash
# Publica a árvore de desenvolvimento ($SAPUCAHY_DEV) na pasta de produção
# ($SAPUCAHY_HOME), com backup e tag da imagem anterior antes da troca.
set -euo pipefail
umask 077
dev="${SAPUCAHY_DEV:-$PWD}"
home="${SAPUCAHY_HOME:-$HOME/sapucahy}"
cd "$dev"
mkdir -p "$home" "$HOME/.config/sapucahy" "$HOME/.config/systemd/user"
if [[ ! -s "$HOME/.config/sapucahy/setup" ]]; then openssl rand -hex 24 > "$HOME/.config/sapucahy/setup"; fi
if [[ ! -f "$home/.env" ]]; then
  echo "Crie $home/.env a partir de .env.example (ORIGIN é obrigatório) e rode de novo." >&2
  exit 1
fi
if [[ -f "$home/compose.yaml" ]]; then
  SAPUCAHY_HOME="$home" "$home/ops/backup.sh"
  docker image tag sapucahy:current sapucahy:previous
fi
rsync -a Dockerfile .dockerignore compose.yaml .env.example statuses.json package*.json *.tsx index.html style.css tsconfig.json vite.config.mjs LICENSE README.md \
  public migrations skills server.mjs model.mjs recurrence.mjs store.mjs config.mjs ics.mjs capture.mjs csv.mjs i18n.ts locale.mjs messages.mjs ops "$home/"
cd "$home"
docker compose build
docker compose up -d --wait
sed "s#%h/sapucahy#$home#" ops/sapucahy-backup.service > "$HOME/.config/systemd/user/sapucahy-backup.service"
install -m 600 ops/sapucahy-backup.timer "$HOME/.config/systemd/user/"
chmod 600 "$HOME/.config/systemd/user/sapucahy-backup.service"
systemctl --user daemon-reload
systemctl --user enable --now sapucahy-backup.timer
