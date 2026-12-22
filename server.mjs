import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { randomUUID as uuid } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { config, configure } from "./config.mjs";
import { calendar } from "./ics.mjs";
import { localDay, shift } from "./recurrence.mjs";
import { z } from "zod";
import {
  open,
  advance,
  projections,
  instantiate,
  can,
  apply,
  path,
  scope,
  prepare,
  password,
  equal,
  digest,
  deny,
  hidden,
  token,
  visible,
  stamp,
  json,
  conflict,
} from "./store.mjs";
import {
  isOpen,
  models,
  change,
  grant,
  parse,
  fail,
  secret,
  logEntry,
  feed,
  importBatch,
  responses,
} from "./model.mjs";

const PORT = Number(process.env.PORT || 3111);
const origin = process.env.ORIGIN || "http://127.0.0.1:" + PORT;
export function create(dir, setup, options) {
  if (options) configure(options);
  const s = open(dir),
    { run, all, one, tx, log } = s;
  const app = new Hono(),
    api = new Hono();
  const cookie = origin.startsWith("https") ? "__Host-sapucahy" : "sapucahy";
  const owner = {
    admin: true,
    actor: {
      id: "owner",
      name: config.owner,
      client: "Sapucahy Web",
      source: "sessão",
    },
  };
  const attempts = [];
  const initialized = () => !!one("SELECT name FROM users");
  const routes = {};
  app.use(
    "*",
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        frameAncestors: ["'none'"],
      },
    }),
  );
  app.onError((e, c) => {
    if (!e.status) console.error(e.name, e.code, e.stack?.split("\n")[1]);
    return c.json(
      { error: e.status ? e.message : "Falha interna" },
      e.status || 500,
    );
  });
  api.use("*", bodyLimit({ maxSize: 512 * 1024 }), async (c, next) => {
    c.header("Cache-Control", "no-store");
    const h = c.req.header("Authorization");
    if (
      c.req.method !== "GET" &&
      (!c.req.header("Content-Type")?.startsWith("application/json") ||
        (!h && c.req.header("Origin") !== origin))
    )
      deny();
    let user;
    if (h?.startsWith("Bearer ")) {
      let row = one("SELECT * FROM agents WHERE hash=?", digest(h.slice(7)));
      if (!row) fail(401, "Token inválido");
      const meta = (k) => decodeURIComponentSafe(c.req.header("X-" + k));
      user = {
        grants: JSON.parse(row.grants),
        actor: {
          id: row.id,
          name: row.name,
          client: meta("Client") || "API",
          model: meta("Model"),
          modelVersion: meta("Model-Version"),
          source: "token",
          provenance: "declarado",
        },
      };
    } else if (
      one(
        "SELECT hash FROM sessions WHERE hash=? AND expires>?",
        digest(getCookie(c, cookie) || ""),
        Date.now(),
      )
    )
      user = owner;
    if (
      !user &&
      !["/api/v1/session", "/api/v1/login", "/api/v1/health"].includes(
        c.req.path,
      )
    )
      fail(401, "Entre novamente");
    c.set("user", user);
    await next();
  });
  // opts: a zod body schema, or { body, response, query: {name: description} }.
  function endpoint(method, url, summary, handler, opts = {}) {
    const { body: schema, response, query = {} } = opts.safeParse
      ? { body: opts }
      : opts;
    const key = "/api/v1" + url.replace(/:(\w+)/g, "{$1}");
    routes[key] ??= {};
    Object.assign(routes[key], {
      [method]: {
        summary,
        parameters: [
          ...[...url.matchAll(/:(\w+)/g)].map((m) => ({
            name: m[1],
            in: "path",
            required: true,
            schema: { type: "string" },
          })),
          ...Object.entries(query).map(([name, description]) => ({
            name,
            in: "query",
            required: false,
            description,
            schema: { type: "string" },
          })),
        ],
        ...(schema
          ? {
              requestBody: {
                required: true,
                content: {
                  "application/json": { schema: z.toJSONSchema(schema) },
                },
              },
            }
          : {}),
        responses: {
          200: {
            description: "OK",
            ...(response && {
              content: {
                "application/json": { schema: z.toJSONSchema(response) },
              },
            }),
          },
          default: {
            description: "Erro",
            content: {
              "application/json": {
                schema: { type: "object", properties: { error: { type: "string" } } },
              },
            },
          },
        },
      },
    });
    api[method](url, async (c) => {
      const user = c.get("user");
      let b =
        method === "get"
          ? {}
          : await c.req.json().catch(() => fail(400, "JSON inválido"));
      if (schema) b = parse(schema, b);
      const result = handler(c, user, b);
      return result instanceof Response ? result : c.json(result);
    });
  }
  const get = (...a) => endpoint("get", ...a),
    post = (...a) => endpoint("post", ...a);
  const admin = (u) => {
    if (!u?.admin) deny();
  };
  get("/health", "Disponibilidade", () => ({ ok: !!one("SELECT 1") }), {
    response: responses.ok,
  });
  get(
    "/session",
    "Estado da sessão, dono, fuso e versão",
    (_, u) => ({
      logged: !!u,
      setup: !initialized(),
      owner: config.owner,
      timezone: config.timezone,
      version: config.version,
      actor: u?.actor,
      grants: u?.grants,
    }),
    { response: responses.session },
  );
  post(
    "/login",
    "Entrar ou configurar primeiro acesso",
    (c, u, b) => {
      while (attempts.length && attempts[0] < Date.now() - 60000)
        attempts.shift();
      if (attempts.length >= 10) fail(429, "Aguarde um minuto");
      attempts.push(Date.now());
      const session = token();
      tx(() => {
        const row = one("SELECT hash FROM users");
        if (!row) {
          if (!setup || !equal(setup, b.code || "")) deny();
          run(
            "INSERT INTO users VALUES(?,?)",
            config.owner,
            password(b.password),
          );
          log(owner.actor, "configurou a conta");
        } else if (
          !equal(row.hash, password(b.password, row.hash.split(":")[0]))
        )
          deny();
        run("DELETE FROM sessions WHERE expires<=?", Date.now());
        run(
          "INSERT INTO sessions VALUES(?,?)",
          digest(session),
          Date.now() + 604800000,
        );
      });
      setCookie(c, cookie, session, {
        secure: origin.startsWith("https"),
        httpOnly: true,
        sameSite: "Strict",
        path: "/",
        maxAge: 604800,
      });
      return { ok: true };
    },
    secret,
  );
  post("/logout", "Encerrar sessão", (c, u) => {
    admin(u);
    run("DELETE FROM sessions WHERE hash=?", digest(getCookie(c, cookie)));
    deleteCookie(c, cookie, { path: "/" });
    return { ok: true };
  });
  function list(u) {
    const map = s.records();
    return [...map.values()].filter((x) => can(map, u, x));
  }
  get(
    "/records",
    "Registros autorizados por type, parent, status ou q",
    (c, u) => {
      const { type, parent, status, q } = c.req.query();
      return list(u).filter(
        (x) =>
          (!type || x.type === type) &&
          (!status || x.status === status) &&
          (!parent || x.parent === parent) &&
          (!q ||
            [
              x.title,
              x.notes,
              x.next,
              x.owner,
              ...(x.checklist || []).map((i) => i.text),
            ]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase())),
      );
    },
    {
      response: responses.records,
      query: {
        type: "space, project, collection, task, block, link, view ou update",
        parent: "ID do registro pai direto",
        status: "Status exato da ficha",
        q: "Texto em título, notas, próxima ação, responsável e checklist",
      },
    },
  );
  get(
    "/records/:id",
    "Consultar ficha",
    (c, u) => list(u).find((x) => x.id === c.req.param("id")) || hidden(),
    { response: responses.record },
  );
  get(
    "/occurrences",
    "Previsões do calendário entre from e to, até 366 dias",
    (c, u) => {
      const { from, to } = parse(
        z.object({ from: z.iso.date(), to: z.iso.date() }),
        c.req.query(),
      );
      if (from > to || Date.parse(to) - Date.parse(from) > 365 * 86400000)
        fail(422, "Intervalo inválido");
      return projections(s, s.records(), u, from, to);
    },
    {
      response: responses.occurrences,
      query: { from: "AAAA-MM-DD", to: "AAAA-MM-DD, até 366 dias depois" },
    },
  );
  post(
    "/occurrences/materialize",
    "Criar uma ocorrência prevista",
    (c, u, b) =>
      tx(() => {
        admin(u);
        const map = s.records(),
          source = map.get(b.series);
        if (!source) hidden();
        if (source.version !== b.version) conflict();
        return instantiate(s, map, u, source, b.due);
      }),
    z.strictObject({
      series: z.string().uuid(),
      version: z.number().int(),
      due: z.iso.date(),
    }),
  );
  get("/graph/:id", "Vizinhos de uma ficha", (c, u) => {
    const rows = list(u),
      id = c.req.param("id");
    if (!rows.some((x) => x.type === "task" && x.id === id)) hidden();
    const links = rows.filter(
      (x) =>
        x.type === "link" && !x.archived && [x.parent, x.target].includes(id),
    );
    return {
      links,
      nodes: rows.filter(
        (x) =>
          x.id === id || links.some((l) => [l.parent, l.target].includes(x.id)),
      ),
    };
  }, { response: responses.graph });
  get("/context/:id", "Retomar projeto", (c, u) => {
    const map = s.records(),
      id = c.req.param("id"),
      root = map.get(id);
    if (!can(map, u, root) || !["space", "project"].includes(root.type))
      hidden();
    const rows = list(u).filter(
      (x) => !x.archived && path(map, x).some((r) => r.id === id),
    );
    return {
      root,
      tasks: rows.filter((x) => x.type === "task" && isOpen(x)),
      dependencies: rows.filter((x) => x.relation === "depende de"),
      updates: rows
        .filter((x) => x.type === "update")
        .sort((a, b) => b.updated.localeCompare(a.updated))
        .slice(0, 12),
      recent: history(u, map)
        .filter((e) => e.refs?.includes(id))
        .slice(0, 12),
    };
  }, { response: responses.context });
  get("/export/:id", "Space em JSON ou coleção em CSV", (c, u) => {
    const id = c.req.param("id"),
      map = s.records(),
      root = map.get(id);
    if (!can(map, u, root)) hidden();
    if (root.type === "space")
      return list(u).filter((x) => scope(map, x).space === id);
    if (root.type !== "collection") hidden();
    const csv = (v) =>
      '"' +
      String(v ?? "")
        .replace(/^(?=\s*[=+@-]|[\t\r])/, "'")
        .replaceAll('"', '""') +
      '"';
    const rows = list(u).filter((x) => x.collection === id);
    c.header("Content-Type", "text/csv; charset=utf-8");
    return c.body(
      "\ufeff" +
        [
          [
            "Título",
            "Status",
            "Responsável",
            "Prazo",
            "Próxima ação",
            "Checklist",
            ...root.fields.map((f) => f.name),
          ],
          ...rows.map((x) => [
            x.title,
            x.status,
            x.owner,
            x.due,
            x.next,
            (x.checklist || [])
              .map((i) => (i.done ? "[x] " : "[ ] ") + i.text)
              .join("\n"),
            ...root.fields.map((f) => x.extra?.[f.name]),
          ]),
        ]
          .map((r) => r.map(csv).join(","))
          .join("\r\n"),
    );
  });
  function history(u, map, since = 0) {
    return all("SELECT * FROM events WHERE seq>? ORDER BY seq DESC", since)
      .map((r) => ({ seq: r.seq, ...JSON.parse(r.doc) }))
      .filter((e) => visible(map, u, e));
  }
  get(
    "/history",
    "Eventos autorizados, do mais recente ao mais antigo",
    (c, u) => {
      const { client, agent, model, project, item, from, to, since, limit } =
        c.req.query();
      const rows = history(u, s.records(), Number(since) || 0).filter(
        (e) =>
          (!client || client === e.actor.client) &&
          (!agent || agent === e.actor.id) &&
          (!model || model === e.actor.model) &&
          (!project || e.refs?.includes(project)) &&
          (!item || e.item === item) &&
          (!from || e.time >= from) &&
          (!to || e.time <= to),
      );
      return Number(limit) > 0 ? rows.slice(0, Number(limit)) : rows;
    },
    {
      response: responses.events,
      query: {
        since: "Só eventos com seq maior que este (cursor incremental)",
        limit: "Máximo de eventos",
        client: "Cliente declarado",
        agent: "ID do agente",
        model: "Modelo declarado",
        project: "ID de projeto ou Space",
        item: "ID da ficha",
        from: "Início em UTC ISO 8601",
        to: "Fim em UTC ISO 8601",
      },
    },
  );
  function once(c, u, b, fn) {
    return tx(() => {
      const raw = c.req.header("Idempotency-Key");
      if (!raw) return fn();
      const key = u.actor.id + ":" + digest(raw),
        hash = digest(c.req.path + json(b)),
        prev = one("SELECT * FROM requests WHERE key=?", key);
      if (prev) {
        if (prev.digest !== hash) conflict();
        const result = JSON.parse(prev.result),
          map = s.records();
        if (
          result.change
            ? !visible(map, u, result)
            : !can(map, u, map.get(result.id))
        )
          hidden();
        return result;
      }
      const r = fn();
      run("INSERT INTO requests VALUES(?,?,?)", key, hash, json(r));
      return r;
    });
  }
  post(
    "/changes",
    "Criar ou editar diretamente",
    (c, u, b) => once(c, u, b, () => apply(s, s.records(), u, b)),
    { body: change, response: responses.record },
  );
  post(
    "/log",
    "Registrar avanço numa ficha ou projeto (direito log ou write, sem aprovação)",
    (c, u, b) =>
      once(c, u, b, () => {
        const map = s.records(),
          parent = map.get(b.parent);
        if (!parent || !["task", "project"].includes(parent.type)) hidden();
        const op = can(map, u, parent, "write") ? "write" : "log";
        return apply(
          s,
          map,
          u,
          { type: "update", data: { parent: b.parent, text: b.text } },
          undefined,
          { op },
        );
      }),
    { body: logEntry, response: responses.record },
  );
  post(
    "/propose",
    "Enviar proposta",
    (c, u, b) =>
      once(c, u, b, () => {
        const map = s.records(),
          { old, x } = prepare(map, u, b, "suggest");
        const info = scope(map, x);
        if (!old) {
          info.refs = info.refs.filter((id) => id !== x.id);
          if (info.item === x.id) delete info.item;
          if (info.project === x.id) delete info.project;
        }
        const p = {
          ...info,
          id: uuid(),
          change: b,
          actor: u.actor,
          time: stamp(),
          state: "pendente",
        };
        run("INSERT INTO proposals VALUES(?,?)", p.id, json(p));
        log(u.actor, "sugeriu", { ...info, proposal: p.id, change: b });
        return p;
      }),
    { body: change, response: responses.proposal },
  );
  get(
    "/proposals",
    "Fila de sugestões",
    (_, u) => {
      let map = s.records();
      return all("SELECT doc FROM proposals ORDER BY rowid DESC")
        .map((r) => JSON.parse(r.doc))
        .filter(
          (p) => u.admin || (p.actor.id === u.actor.id && visible(map, u, p)),
        );
    },
    { response: responses.proposals },
  );
  post(
    "/decision/:id",
    "Aprovar ou rejeitar",
    (c, u, b) =>
      tx(() => {
        admin(u);
        let p =
          JSON.parse(
            one("SELECT doc FROM proposals WHERE id=?", c.req.param("id"))
              ?.doc || "null",
          ) || hidden();
        if (p.state !== "pendente") conflict();
        if (b.approve) {
          const row = one(
            "SELECT grants FROM agents WHERE id=? AND hash IS NOT NULL",
            p.actor.id,
          );
          if (!row) deny();
          const map = s.records();
          prepare(map, { grants: JSON.parse(row.grants) }, p.change, "suggest");
          p.result = apply(s, map, u, p.change, {
            by: u.actor,
            suggested: p.actor,
            id: p.id,
          }).id;
        } else
          log(u.actor, "rejeitou", {
            space: p.space,
            refs: p.refs,
            proposal: p.id,
          });
        p.state = b.approve ? "aprovada" : "rejeitada";
        run("UPDATE proposals SET doc=? WHERE id=?", json(p), p.id);
        return p;
      }),
    z.strictObject({ approve: z.boolean() }),
  );
  post("/undo/:seq", "Desfazer com conferência de versão", (c, u) =>
    tx(() => {
      admin(u);
      const e = JSON.parse(
        one("SELECT doc FROM events WHERE seq=?", c.req.param("seq"))?.doc ||
          "null",
      );
      if (!e?.after) hidden();
      const { id, type, version } = e.after;
      const {
        id: i,
        type: t,
        updated: d,
        version: v,
        ...data
      } = e.before || { archived: true };
      const current = s.records();
      const prior = current.get(id);
      if (prior.version !== version) conflict();
      if (e.generated) {
        const child = current.get(e.generated);
        if (!child || child.version !== 1) conflict();
        apply(
          s,
          current,
          u,
          {
            type: "task",
            id: child.id,
            version: child.version,
            data: { archived: true },
          },
          { undo: e.seq },
        );
      }
      if (e.before)
        for (const k of Object.keys(prior))
          if (!(k in e.before)) data[k] = undefined;
      const restored = apply(s, current, u, { id, type, version, data }, { undo: e.seq });
      // Blocks archived together with their task come back after it.
      for (const b of e.cascaded || []) {
        const block = current.get(b);
        if (block?.archived)
          apply(
            s,
            current,
            u,
            { type: "block", id: b, version: block.version, data: { archived: undefined } },
            { undo: e.seq },
            { quiet: true },
          );
      }
      return restored;
    }),
  );
  get(
    "/review",
    "Revisão semanal: Entrada, projetos sem próxima ação, fichas paradas, cobranças, prazos e bloqueios",
    (c, u) => {
      const stale = Math.min(365, Math.max(1, Number(c.req.query("stale")) || 14));
      const map = s.records(),
        rows = list(u).filter((x) => !x.archived),
        day = localDay(),
        week = shift(day, 7);
      const tasks = rows.filter((x) => x.type === "task" && isOpen(x));
      const under = (x, id) => path(map, x).some((r) => r.id === id);
      const touched = (t) =>
        rows
          .filter((x) => x.type === "update" && x.parent === t.id)
          .reduce((max, x) => (x.updated > max ? x.updated : max), t.updated);
      const limit = new Date(Date.now() - stale * 86400000).toISOString();
      const links = rows.filter(
        (x) => x.type === "link" && x.relation === "depende de",
      );
      // A depende de B: when B is blocked, A (and whatever depends on A) waits.
      const affected = (id) => {
        const seen = new Set([id]),
          queue = [id];
        while (queue.length) {
          const next = queue.shift();
          for (const l of links)
            if (l.target === next && !seen.has(l.parent)) {
              seen.add(l.parent);
              queue.push(l.parent);
            }
        }
        seen.delete(id);
        return [...seen].map((x) => map.get(x)).filter((x) => can(map, u, x));
      };
      const last = u.admin
        ? one(
            "SELECT doc FROM events WHERE json_extract(doc,'$.action')='concluiu a revisão' ORDER BY seq DESC LIMIT 1",
          )
        : null;
      const byDue = (a, b) => a.due.localeCompare(b.due);
      return {
        day,
        stale,
        lastReview: last ? JSON.parse(last.doc).time : null,
        inbox: tasks.filter((t) => t.inbox),
        projects: rows.filter(
          (p) =>
            p.type === "project" &&
            !tasks.some((t) => t.next?.trim() && under(t, p.id)),
        ),
        staleTasks: tasks
          .filter((t) => touched(t) < limit)
          .sort((a, b) => touched(a).localeCompare(touched(b))),
        followUps: tasks.filter((t) => t.follow && t.follow <= day),
        overdue: tasks.filter((t) => t.due && t.due < day).sort(byDue),
        upcoming: tasks
          .filter((t) => t.due && t.due >= day && t.due <= week)
          .sort(byDue),
        blocked: tasks
          .filter((t) => t.status === "Bloqueado")
          .map((task) => ({ task, affects: affected(task.id) })),
      };
    },
    {
      response: responses.review,
      query: { stale: "Dias sem atualização para considerar parada (padrão 14)" },
    },
  );
  post("/review/done", "Registrar a revisão semanal concluída", (c, u) =>
    tx(() => {
      admin(u);
      log(u.actor, "concluiu a revisão");
      return { ok: true };
    }),
  );
  get("/feeds", "Calendários iCal publicados", (_, u) => {
    admin(u);
    return all(
      "SELECT id,name,spaces,private,created,hash IS NULL AS revoked FROM feeds ORDER BY created DESC",
    ).map((r) => ({
      ...r,
      spaces: JSON.parse(r.spaces),
      private: !!r.private,
      revoked: !!r.revoked,
    }));
  });
  post(
    "/feeds/new",
    "Criar endereço iCal somente leitura",
    (_, u, b) =>
      tx(() => {
        admin(u);
        const map = s.records();
        if (b.spaces.some((id) => map.get(id)?.type !== "space")) hidden();
        const value = token(),
          id = uuid();
        run(
          "INSERT INTO feeds VALUES(?,?,?,?,?,?)",
          id,
          b.name,
          digest(value),
          json(b.spaces),
          b.private ? 1 : 0,
          stamp(),
        );
        log(u.actor, "criou calendário", { feed: id, name: b.name });
        return { id, token: value, path: "/cal/" + value + ".ics" };
      }),
    feed,
  );
  post("/feeds/:id/revoke", "Revogar endereço iCal", (c, u) =>
    tx(() => {
      admin(u);
      run("UPDATE feeds SET hash=NULL WHERE id=?", c.req.param("id"));
      log(u.actor, "revogou calendário", { feed: c.req.param("id") });
      return { ok: true };
    }),
  );
  post(
    "/import",
    "Importar linhas de CSV como fichas de uma coleção, numa só transação",
    (_, u, b) =>
      tx(() => {
        admin(u);
        const map = s.records(),
          col = map.get(b.collection);
        if (col?.type !== "collection" || col.archived) hidden();
        const batch = uuid(),
          items = [];
        b.rows.forEach((row, i) => {
          try {
            items.push(
              apply(
                s,
                map,
                u,
                {
                  type: "task",
                  data: {
                    status: "A fazer",
                    ...row,
                    parent: col.parent,
                    collection: col.id,
                  },
                },
                { import: batch },
                { quiet: true },
              ).id,
            );
          } catch (e) {
            if (e.status) e.message = "Linha " + (i + 1) + ": " + e.message;
            throw e;
          }
        });
        const info = scope(map, col);
        log(u.actor, "importou", {
          ...info,
          batch,
          count: items.length,
          items,
          name: col.title,
        });
        return { batch, count: items.length, items };
      }),
    importBatch,
  );
  post("/import/:batch/undo", "Desfazer uma importação", (c, u) =>
    tx(() => {
      admin(u);
      const row = all("SELECT doc FROM events ORDER BY seq DESC")
        .map((r) => JSON.parse(r.doc))
        .find((e) => e.action === "importou" && e.batch === c.req.param("batch"));
      if (!row) hidden();
      const map = s.records(),
        archived = [],
        kept = [];
      for (const id of row.items) {
        const x = map.get(id);
        if (!x || x.archived) continue;
        if (x.version !== 1) {
          kept.push(id);
          continue;
        }
        apply(
          s,
          map,
          u,
          { type: "task", id, version: 1, data: { archived: true } },
          { undo: row.batch },
          { quiet: true },
        );
        archived.push(id);
      }
      log(u.actor, "desfez importação", {
        space: row.space,
        project: row.project,
        refs: row.refs,
        batch: row.batch,
        count: archived.length,
        kept,
      });
      return { archived: archived.length, kept };
    }),
  );
  get(
    "/skill",
    "Arquivos da skill do agente na versão deste servidor",
    () => {
      const root = "skills/sapucahy",
        files = {};
      const walk = (dir) => {
        for (const name of readdirSync(dir)) {
          const f = join(dir, name);
          if (statSync(f).isDirectory()) walk(f);
          else files[relative(root, f)] = readFileSync(f, "utf8");
        }
      };
      walk(root);
      return { name: "sapucahy", version: config.version, files };
    },
    { response: responses.skill },
  );
  get("/agents", "Listar agentes", (_, u) => {
    admin(u);
    return all("SELECT id,name,grants,hash IS NULL AS revoked FROM agents").map(
      (r) => ({ ...r, grants: JSON.parse(r.grants) }),
    );
  });
  post(
    "/agents/new",
    "Criar token individual",
    (_, u, b) =>
      tx(() => {
        admin(u);
        if (one("SELECT id FROM agents WHERE name=?", b.name))
          fail(409, "Escolha outro nome");
        const value = token(),
          id = uuid();
        run(
          "INSERT INTO agents VALUES(?,?,?,?)",
          id,
          b.name,
          digest(value),
          json(b.grants),
        );
        log(u.actor, "criou agente", { agent: id, ...b });
        return { id, token: value };
      }),
    grant,
  );
  post("/agents/:id/revoke", "Revogar acesso", (c, u) =>
    tx(() => {
      admin(u);
      const id = c.req.param("id");
      run("UPDATE agents SET hash=NULL WHERE id=?", id);
      log(u.actor, "revogou agente", { agent: id });
      return { ok: true };
    }),
  );
  get("/openapi.json", "OpenAPI", () => ({
    openapi: "3.1.0",
    info: {
      title: "Sapucahy",
      version: config.version,
      description:
        "API do planner Sapucahy. Agentes usam token Bearer próprio, Idempotency-Key em POST e version para evitar conflitos. X-Client, X-Model e X-Model-Version declaram a proveniência.",
    },
    servers: [{ url: origin + "/api/v1" }],
    security: [{ bearer: [] }],
    paths: routes,
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
      schemas: Object.fromEntries(
        Object.entries(models).map(([k, v]) => [k, z.toJSONSchema(v)]),
      ),
    },
  }));
  app.route("/api/v1", api);
  // Read-only calendar feed. The token lives in the path because calendar
  // apps cannot send headers; only its hash is stored.
  app.get("/cal/:file", (c) => {
    const file = c.req.param("file");
    const row =
      file.endsWith(".ics") &&
      one("SELECT * FROM feeds WHERE hash=?", digest(file.slice(0, -4)));
    if (!row) return c.text("Calendário indisponível", 404);
    const spaces = JSON.parse(row.spaces),
      map = s.records();
    const reader = row.private
      ? { admin: true }
      : { grants: Object.fromEntries(spaces.map((id) => [id, ["read"]])) };
    const rows = [...map.values()].filter(
      (x) =>
        !x.archived &&
        can(map, reader, x) &&
        spaces.includes(scope(map, x).space),
    );
    const day = localDay();
    const body = calendar({
      name: row.name,
      tasks: rows.filter((x) => x.type === "task"),
      blocks: rows.filter(
        (x) => x.type === "block" && rows.includes(map.get(x.parent)),
      ),
      forecasts: projections(s, map, reader, day, shift(day, 180)).filter(
        (f) => rows.includes(map.get(f.series)),
      ),
      titleOf: (id) => map.get(id)?.title || "",
    });
    c.header("Content-Type", "text/calendar; charset=utf-8");
    c.header("Cache-Control", "private, max-age=300");
    return c.body(body);
  });
  app.use("*", serveStatic({ root: "./dist" }));
  return { app, s };
}
function decodeURIComponentSafe(v) {
  try {
    return v ? decodeURIComponent(v).slice(0, 100) : undefined;
  } catch {
    return undefined;
  }
}
if (import.meta.main) {
  const dir = process.env.DATA || "data";
  const { app, s } = create(
    dir,
    process.env.SETUP_FILE
      ? readFileSync(process.env.SETUP_FILE, "utf8").trim()
      : process.env.SETUP,
  );
  function syncCalendar() {
    try {
      advance(s);
    } catch (e) {
      console.error("Falha ao atualizar calendário", e.name, e.code);
    }
  }
  syncCalendar();
  setInterval(syncCalendar, 60000).unref();
  serve({
    fetch: app.fetch,
    port: PORT,
    hostname: process.env.HOST || "127.0.0.1",
  });
}
