#!/usr/bin/env bash
set -euo pipefail
: "${RESTIC_REPOSITORY:?Defina o destino aprovado}" "${RESTIC_PASSWORD_FILE:?Defina o arquivo de senha}"
[[ ${1:-} == --destino-aprovado ]] || exit 2
restic backup "${SAPUCAHY_BACKUPS:-$HOME/backups/sapucahy}"
