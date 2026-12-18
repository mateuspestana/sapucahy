#!/usr/bin/env bash
# Empacota a CLI e a skill (sapucahy-VERSÃO.tgz) e instala numa pasta temporária.
set -eu
mkdir -p reports
version=$(node -p 'require("./package.json").version')
dir=$(mktemp -d)
cp -R cli.mjs capture.mjs locale.mjs skills LICENSE "$dir/"
node --input-type=module - "$dir" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const {name,version,description,bin,type,license,author,repository,engines,files}=JSON.parse(readFileSync('package.json'))
writeFileSync(process.argv[2]+'/package.json',JSON.stringify({name,version,description,bin,type,license,author,repository,engines,files},null,2))
JS
npm pack "$dir" --silent
npm install --no-audit --no-fund --prefix "$dir/install" "./sapucahy-$version.tgz"
"$dir/install/node_modules/.bin/sapucahy" help >/dev/null
echo "$dir/install/node_modules" > reports/cli-path
echo "sapucahy-$version.tgz"
