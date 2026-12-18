#!/usr/bin/env sh
set -eu
sapucahy whoami --json | node -e 'const s=JSON.parse(require("node:fs").readFileSync(0,"utf8")); if(!s.logged||!s.grants)process.exit(1);console.log("Sapucahy conectado")'
