import { DatabaseSync, backup } from "node:sqlite";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  cpSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join } from "node:path";
const [mode, dir] = process.argv.slice(2);
const file = join(dir, "planner.sqlite");
function checksums(root, base = "") {
  const sums = {};
  for (let name of readdirSync(join(root, base))) {
    const rel = join(base, name);
    if (
      ["manifest.json", "planner.sqlite-shm", "planner.sqlite-wal"].includes(
        rel,
      )
    )
      continue;
    const f = join(root, rel);
    if (statSync(f).isDirectory()) Object.assign(sums, checksums(root, rel));
    else sums[rel] = createHash("sha256").update(readFileSync(f)).digest("hex");
  }
  return sums;
}
if (mode === "backup") {
  mkdirSync(dir, { mode: 0o700 });
  const source = new DatabaseSync("/data/planner.sqlite", { readOnly: true });
  await backup(source, file);
  source.close();
  if (existsSync("/data/attachments"))
    cpSync("/data/attachments", join(dir, "attachments"), { recursive: true });
}
const db = new DatabaseSync(file, { readOnly: true });
if (
  db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
  db.prepare("PRAGMA foreign_key_check").all().length
)
  throw Error("Banco inválido");
const counts = Object.fromEntries(
  ["records", "events", "agents", "users", "migrations"].map((t) => [
    t,
    db.prepare("SELECT count(*) AS n FROM " + t).get().n,
  ]),
);
db.close();
const hashes = checksums(dir);
const manifest = join(dir, "manifest.json");
if (mode === "backup")
  writeFileSync(
    manifest,
    JSON.stringify({ created: new Date(), counts, hashes }, null, 2),
    { mode: 0o600 },
  );
else {
  const expected = JSON.parse(readFileSync(manifest));
  if (
    JSON.stringify(counts) !== JSON.stringify(expected.counts) ||
    JSON.stringify(hashes) !== JSON.stringify(expected.hashes)
  )
    throw Error("Manifesto divergente");
}
console.log("Integridade OK", counts);
