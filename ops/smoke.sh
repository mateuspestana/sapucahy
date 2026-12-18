#!/usr/bin/env bash
set -euo pipefail
umask 077
tmp=$(mktemp -d)
name="sapucahy-smoke-$$"
mkdir "$tmp/data" "$tmp/backups"
openssl rand -hex 32 > "$tmp/setup"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
launch(){
docker run --name "$name" --rm -d --network none -v "$1:/data" -v "$tmp/setup:/setup:ro" -e SETUP_FILE=/setup -e ORIGIN=http://localhost:3110 sapucahy:current >/dev/null
for i in {1..20}; do
 if docker exec "$name" node -e "fetch('http://localhost:3110/api/v1/health').then(r=>process.exit(r.ok?0:1))" 2>/dev/null; then return; fi
 sleep 1
done
exit 1
}
check(){
docker exec -i "$name" node --input-type=module - "$1" <<'JS'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let cookie=''
async function call(route,data){
 const res=await fetch('http://localhost:3110/api/v1/'+route,{method:data?'POST':'GET',headers:{Origin:'http://localhost:3110','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(data)})
 assert.ok(res.ok,route+' '+res.status)
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return res.json()
}
await call('login',{code:readFileSync('/setup','utf8').trim(),password:readFileSync('/setup','utf8').trim()})
if(process.argv[2]==='init'){
const p=await call('changes',{type:'space',data:{title:'Exemplo',color:'#448811'}})
await call('changes',{type:'task',data:{title:'Restaurar',parent:p.id,status:'A fazer'}})
await call('agents/new',{name:'Assistente',grants:{[p.id]:['read']}})
}
assert.equal((await call('records'))[1].title,'Restaurar')
assert.equal((await call('agents')).length,1)
assert.equal((await call('history')).length,4)
console.log(process.argv[2],'OK')
JS
}
launch "$tmp/data"
check init
docker stop "$name" >/dev/null
launch "$tmp/data"
check recreate
docker run --rm --network none -v "$tmp/data:/data" -v "$tmp/backups:/out" sapucahy:current node backup.mjs backup /out/test
docker stop "$name" >/dev/null
cp -a "$tmp/backups/test" "$tmp/restored"
docker run --rm --network none -v "$tmp/restored:/restore" sapucahy:current node backup.mjs verify /restore
launch "$tmp/restored"
check restore
echo "Teste isolado em $tmp"
