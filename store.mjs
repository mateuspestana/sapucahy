import { dates, shift, localDay, nextDue } from "./recurrence.mjs";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  createHash,
  randomUUID as uuid,
  argon2Sync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { sql } from "drizzle-orm";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import {
  isOpen,
  models,
  change,
  parse,
  fail,
  validateExtra,
} from "./model.mjs";
import { isPrivateTitle } from "./config.mjs";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export const token = () => randomBytes(32).toString("hex");
export function password(value, salt = token()) {
  return (
    salt +
    ":" +
    argon2Sync("argon2id", {
      message: value,
      nonce: salt,
      parallelism: 1,
      tagLength: 32,
      memory: 65536,
      passes: 3,
    }).toString("hex")
  );
}
export const equal = (a, b) =>
  timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
export const stamp = () => new Date().toISOString();
export const hidden = () => fail(404, "Registro indisponível");
export const deny = () => fail(403, "Operação não permitida");
export const conflict = () =>
  fail(409, "O registro mudou. Atualize e revise a alteração.");
export const json = JSON.stringify;
const dialect = new SQLiteSyncDialect();
export function open(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dir + "/planner.sqlite");
  const run = (s, ...p) => db.prepare(s).run(...p),
    one = (s, ...p) => db.prepare(s).get(...p),
    all = (s, ...p) => db.prepare(s).all(...p);
  function tx(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      let r = fn();
      db.exec("COMMIT");
      return r;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)",
  );
  for (let file of readdirSync("migrations").sort())
    if (!one("SELECT name FROM migrations WHERE name=?", file))
      tx(() => {
        db.exec(readFileSync("migrations/" + file, "utf8"));
        run("INSERT INTO migrations VALUES(?)", file);
      });
  function records() {
    const query = dialect.sqlToQuery(
      sql`select doc from records order by rowid`,
    );
    return new Map(
      all(query.sql, ...query.params).map((r) => {
        let x = JSON.parse(r.doc);
        return [x.id, x];
      }),
    );
  }
  const save = (x) =>
    run(
      "INSERT INTO records VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET parent=excluded.parent,doc=excluded.doc",
      x.id,
      x.parent ?? null,
      json(x),
    );
  const log = (actor, action, info = {}) =>
    Number(
      run(
        "INSERT INTO events(doc) VALUES(?)",
        json({ actor, action, time: stamp(), ...info }),
      ).lastInsertRowid,
    );
  return { db, run, one, all, tx, records, save, log };
}
export function path(map, x) {
  let seen = new Set(),
    out = [];
  while (x) {
    if (seen.has(x.id)) fail(422, "Ciclo na hierarquia");
    seen.add(x.id);
    out.push(x);
    x = map.get(x.parent);
  }
  return out;
}
export function can(map, user, x, op = "read") {
  if (!x) return false;
  if (user.admin) return true;
  const list = path(map, x);
  if (list.some((r) => r.private)) return false;
  const rights = user.grants[list.at(-1).id] || [];
  if (!rights.includes("read") || !rights.includes(op)) return false;
  return [x.target, x.collection]
    .filter(Boolean)
    .every((id) => can(map, user, map.get(id), op));
}
export function scope(map, x) {
  let list = path(map, x);
  return {
    space: list.at(-1).id,
    project: list.find((r) => r.type === "project")?.id,
    item: list.find((r) => r.type === "task")?.id,
    refs: [
      ...new Set(
        [...list.map((r) => r.id), x.target, x.collection].filter(Boolean),
      ),
    ],
  };
}
export function visible(map, user, e) {
  if (user.admin) return true;
  if (!e.refs?.length) return false;
  return (
    e.refs.every((id) => can(map, user, map.get(id))) &&
    e.refs.every((id) => path(map, map.get(id)).at(-1).id === e.space)
  );
}
export function prepare(map, user, input, op) {
  const { id, version, data, type } = parse(change, input);
  // "log" only appends new updates; anything else needs suggest or write.
  if (op === "log" && (type !== "update" || id)) deny();
  const old = id ? map.get(id) : null;
  if (id && (!old || old.type !== type || !can(map, user, old, op))) hidden();
  if (old && old.version !== version) conflict();
  if (
    !user.admin &&
    (type === "space" ||
      data.private !== undefined ||
      (old && data.parent && data.parent !== old.parent))
  )
    deny();
  const {
    id: ignore,
    version: v,
    updated: u,
    type: t,
    by: author,
    ...prior
  } = old || {};
  // Keep pre-existing custom values readable and editable until the owner selects a fixed status.
  const legacy =
    type === "task" &&
    old &&
    !models.task.shape.status.safeParse(old.status).success &&
    (data.status === undefined || data.status === old.status);
  let values = parse(models[type], {
    ...prior,
    ...data,
    ...(legacy ? { status: "A fazer" } : {}),
  });
  if (legacy) values.status = old.status;
  const x = {
    ...values,
    id: id || uuid(),
    version: (old?.version || 0) + 1,
    type,
    updated: stamp(),
  };
  if (author) x.by = author;
  // Areas listed in PRIVATE_AREAS (default "Saúde") start closed to agents.
  if (["space", "project"].includes(type) && isPrivateTitle(x.title))
    x.private = true;
  const parent = map.get(x.parent);
  if (type !== "space") {
    const kinds = {
      project: ["space", "project"],
      collection: ["space", "project"],
      task: ["space", "project"],
      link: ["task"],
      block: ["task"],
      view: ["collection"],
      update: ["task", "project"],
    };
    if (
      !parent ||
      !kinds[type].includes(parent.type) ||
      !can(map, user, parent, op)
    )
      hidden();
    if (path(map, parent).some((r) => r.id === id))
      fail(422, "Ciclo na hierarquia");
  }
  if (!can(map, user, x, op)) hidden();
  const rows = [...map.values()];
  if (
    old &&
    x.archived &&
    !old.archived &&
    rows.some(
      (r) =>
        !r.archived &&
        r.type !== "update" &&
        // Time blocks belong to their task and are archived with it (see apply).
        !(r.type === "block" && r.parent === id) &&
        (r.parent === id || r.collection === id || r.target === id),
    )
  )
    fail(409, "Há registros vinculados. Remova os vínculos antes de arquivar.");
  if (parent?.archived && !x.archived) fail(422, "O destino foi arquivado");
  if (type === "link" && map.get(x.target)?.archived)
    fail(422, "O destino foi arquivado");
  if (type === "task") {
    if (x.repeat) {
      if (!x.due) fail(422, "Defina o primeiro prazo para repetir.");
      if (x.repeat.until && x.repeat.until < x.due)
        fail(422, "O fim da repetição não pode vir antes do prazo.");
      if (!x.repeat.anchor || (old && old.due !== x.due))
        x.repeat.anchor = Number(x.due.slice(-2));
      if (
        x.repeat.mode === "completion" &&
        x.status === "Concluído" &&
        (!old || old.status === "Concluído")
      )
        fail(422, "Ative a repetição em uma ficha aberta.");
    }
    const col = map.get(x.collection);
    if (
      x.collection &&
      (col?.type !== "collection" ||
        !path(map, x).some((r) => r.id === col.parent))
    )
      fail(422, "Coleção incompatível");
    validateExtra(col?.fields || [], x.extra);
    if (
      !x.archived &&
      isOpen(x) &&
      x.priority &&
      rows.filter(
        (r) =>
          r.type === "task" &&
          isOpen(r) &&
          !r.archived &&
          r.priority === x.priority &&
          r.id !== id,
      ).length >= 3
    )
      fail(422, "Limite de três prioridades por dia");
  }
  if (type === "project" && old && x.parent !== old.parent) {
    if (scope(map, x).space !== scope(map, old).space)
      fail(422, "Mantenha o projeto no mesmo Space");
    const next = new Map(map).set(id, x);
    if (
      rows.some(
        (r) =>
          r.collection &&
          !path(next, r).some((a) => a.id === map.get(r.collection).parent),
      )
    )
      fail(422, "A mudança separaria fichas de suas coleções");
  }
  if (type === "collection") {
    if (old && x.parent !== old.parent) fail(422, "Coleção fixa");
    if (
      new Set(x.fields.map((f) => f.name)).size !== x.fields.length ||
      x.fields.some((f) => f.type === "seleção" && !f.options?.length)
    )
      fail(422, "Confira nomes e opções");
    rows
      .filter((r) => r.collection === id)
      .forEach((r) => validateExtra(x.fields, r.extra));
  }
  if (
    type === "link" &&
    (map.get(x.target)?.type !== "task" || x.target === x.parent)
  )
    fail(422, "Relação inválida");
  if (type === "block" && Date.parse(x.end) <= Date.parse(x.start))
    fail(422, "Confira o horário final");
  return { old, x };
}
export function apply(
  store,
  map,
  user,
  input,
  approval,
  { op = "write", quiet = false } = {},
) {
  const { old, x } = prepare(map, user, input, op);
  if (x.type === "update" && !old) {
    const { id, name, client, model, modelVersion, source } = user.actor;
    x.by = { id, name, client, model, modelVersion, source };
  }
  const completed =
    x.repeat?.mode === "completion" &&
    old?.status !== "Concluído" &&
    x.status === "Concluído" &&
    !x.archived;
  const next = completed ? nextDue(x) : null;
  const rule = x.repeat;
  if (completed) x.repeat = null;
  const fields = Object.keys(x).filter(
    (k) =>
      !["version", "updated", "id", "type"].includes(k) &&
      json(x[k]) !== json(old?.[k]),
  );
  const details = scope(map, x);
  const refs = [
    ...new Set([...details.refs, ...(old ? scope(map, old).refs : [])]),
  ];
  store.save(x);
  map.set(x.id, x);
  if (x.type === "task") {
    if (x.archived || x.repeat?.mode !== "calendar")
      store.run("DELETE FROM calendar_progress WHERE series=?", x.id);
    else if (
      !old ||
      old.archived ||
      x.due !== old.due ||
      json(x.repeat) !== json(old.repeat)
    ) {
      store.run(
        "INSERT OR REPLACE INTO calendar_progress VALUES(?,?)",
        x.id,
        shift(localDay(), -1),
      );
    }
  }
  let cascaded;
  if (x.archived && old && !old.archived) {
    const blocks = [...map.values()].filter(
      (r) => r.type === "block" && r.parent === x.id && !r.archived,
    );
    for (const b of blocks)
      apply(
        store,
        map,
        user,
        {
          type: "block",
          id: b.id,
          version: b.version,
          data: { archived: true },
        },
        approval,
        { op, quiet: true },
      );
    if (blocks.length) {
      cascaded = blocks.map((b) => b.id);
      refs.push(...cascaded);
    }
  }
  let generated;
  if (next) {
    generated = apply(
      store,
      map,
      user,
      { type: "task", data: copyForDate(x, next, rule) },
      { ...approval, recurring: true },
    ).id;
    refs.push(generated);
  }
  if (quiet) return x;
  const action = approval?.undo
    ? "desfez"
    : x.type === "update" && !old
      ? "registrou avanço"
      : old
        ? "alterou"
        : "criou";
  store.log(user.actor, action, {
    ...details,
    refs,
    fields,
    generated,
    cascaded,
    before: old,
    after: x,
    approval,
  });
  return x;
}

function copyForDate(source, due, repeat = null) {
  const { title, parent, collection, owner, next, notes, extra } = source;
  const fields = { ...extra };
  for (const key of Object.keys(fields))
    if (typeof fields[key] === "boolean") fields[key] = false;
  return {
    title,
    parent,
    collection,
    owner,
    next,
    notes,
    extra: fields,
    status: "A fazer",
    checklist: source.checklist?.map(({ text }) => ({ text, done: false })),
    due,
    repeat,
  };
}

export function projections(s, map, user, from, to) {
  const done = new Set(
    s
      .all(
        "SELECT series,due FROM calendar_instances WHERE due BETWEEN ? AND ?",
        from,
        to,
      )
      .map((r) => r.series + r.due),
  );
  const result = [];
  for (const r of map.values()) {
    if (r.repeat?.mode !== "calendar" || !can(map, user, r)) continue;
    for (const due of dates(r, from, to))
      if (!done.has(r.id + due))
        result.push({ series: r.id, version: r.version, due, title: r.title });
  }
  return result;
}
export function instantiate(s, map, user, source, due) {
  if (
    !can(map, user, source, "write") ||
    source.repeat?.mode !== "calendar" ||
    !dates(source, due, due).length
  )
    hidden();
  const existing = s.one(
    "SELECT item FROM calendar_instances WHERE series=? AND due=?",
    source.id,
    due,
  );
  if (existing) {
    const item = map.get(existing.item);
    if (!can(map, user, item)) hidden();
    return item;
  }
  const item = apply(
    s,
    map,
    user,
    { type: "task", data: copyForDate(source, due) },
    { recurring: true },
  );
  s.run(
    "INSERT INTO calendar_instances VALUES(?,?,?)",
    source.id,
    due,
    item.id,
  );
  return item;
}
export function advance(s, today = localDay()) {
  const pending = s.all(
    "SELECT * FROM calendar_progress WHERE through<?",
    today,
  );
  if (!pending.length) return;
  const map = s.records();
  const service = {
    admin: true,
    actor: {
      id: "scheduler",
      name: "Sapucahy",
      client: "Calendário",
      source: "recorrência",
    },
  };
  for (const { series, through } of pending)
    s.tx(() => {
      const source = map.get(series);
      for (const due of dates(source, shift(through, 1), today))
        instantiate(s, map, service, source, due);
      s.run(
        "UPDATE calendar_progress SET through=? WHERE series=?",
        today,
        series,
      );
    });
}
