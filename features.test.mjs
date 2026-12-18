import { test, expect } from "vitest";
import { create } from "./server.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { token } from "./store.mjs";
import { localDay, shift } from "./recurrence.mjs";

function setup(options) {
  const code = token(),
    { app, s } = create(mkdtempSync(join(tmpdir(), "sapucahy-")), code, options);
  let cookie = "";
  async function req(url, body = null, auth = "", status = 200, key = "") {
    const res = await app.request("/api/v1/" + url, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:3111",
        ...(auth
          ? { Authorization: "Bearer " + auth, "X-Client": "Teste", "X-Model": "Modelo%20X" }
          : { Cookie: cookie }),
        ...(key && { "Idempotency-Key": key }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    expect(res.status, url + " " + text.slice(0, 300)).toBe(status);
    if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return text.startsWith("{") || text.startsWith("[") ? JSON.parse(text) : text;
  }
  const make = (type, data) => req("changes", { type, data });
  return { app, s, req, make, login: () => req("login", { code, password: token() }) };
}

test("dono, fuso e áreas privadas configuráveis", async () => {
  const { req, make, s, login } = setup({
    owner: "Lia",
    timezone: "America/Manaus",
    privateAreas: ["Finanças", "Saúde"],
  });
  expect((await req("session")).owner).toBe("Lia");
  await login();
  const session = await req("session");
  expect(session).toMatchObject({ logged: true, owner: "Lia", timezone: "America/Manaus" });
  expect(session.actor.name).toBe("Lia");
  const space = await make("space", { title: "Casa", color: "#335577" });
  expect((await make("project", { title: "financas", parent: space.id })).private).toBe(true);
  expect((await make("project", { title: "SAÚDE", parent: space.id })).private).toBe(true);
  expect((await make("project", { title: "Horta", parent: space.id })).private).toBeUndefined();
  s.db.close();
}, 20000);

test("avanços, revisão, cursor, iCal, importação, skill e OpenAPI", async () => {
  const { req, make, login, app, s } = setup({ owner: "Lia", privateAreas: ["Saúde"] });
  await login();
  const day = localDay();
  const space = await make("space", { title: "Produto", color: "#3d7d63" });
  const orion = await make("project", { title: "Orion", parent: space.id });
  const vazio = await make("project", { title: "Sem próxima", parent: space.id });
  const health = await make("project", { title: "Saúde", parent: space.id });
  const modelar = await make("task", { title: "Modelar dados", parent: orion.id, status: "Bloqueado", next: "Desenhar tabelas", due: shift(day, 2) });
  const api = await make("task", { title: "API de reservas", parent: orion.id, status: "A fazer", due: shift(day, -1), follow: day });
  const tela = await make("task", { title: "Tela de checkout", parent: orion.id, status: "A fazer", inbox: true });
  await make("task", { title: "Exame anual", parent: health.id, status: "A fazer", due: day });
  await make("link", { parent: api.id, target: modelar.id, relation: "depende de" });
  await make("link", { parent: tela.id, target: api.id, relation: "depende de" });
  await make("block", { parent: api.id, start: day + "T13:00:00Z", end: day + "T14:00:00Z" });

  // log: append-only right, no approval, no edits.
  const logger = await req("agents/new", { name: "Diário", grants: { [space.id]: ["read", "log"] } });
  const t = logger.token;
  const entry = await req("log", { parent: modelar.id, text: "Esquema **inicial** pronto" }, t, 200, "k1");
  expect(entry).toMatchObject({ type: "update", parent: modelar.id, by: { name: "Diário", client: "Teste", model: "Modelo X" } });
  expect((await req("log", { parent: modelar.id, text: "Esquema **inicial** pronto" }, t, 200, "k1")).id).toBe(entry.id);
  await req("changes", { type: "update", id: entry.id, version: 1, data: { text: "editado" } }, t, 404);
  await req("changes", { type: "task", id: modelar.id, version: 1, data: { status: "Concluído" } }, t, 404);
  await req("propose", { type: "task", id: modelar.id, version: 1, data: { status: "Concluído" } }, t, 404);
  await req("log", { parent: health.id, text: "não pode" }, t, 404);
  const reader = await req("agents/new", { name: "Leitor", grants: { [space.id]: ["read"] } });
  await req("log", { parent: modelar.id, text: "sem direito" }, reader.token, 404);
  const context = await req("context/" + orion.id, null, t);
  expect(context.updates.map((u) => u.id)).toEqual([entry.id]);
  const event = (await req("history?item=" + modelar.id))[0];
  expect(event.action).toBe("registrou avanço");
  // Archiving a task with updates is allowed (updates are not dependencies).
  const solo = await make("task", { title: "Solo", parent: orion.id, status: "A fazer" });
  await req("log", { parent: solo.id, text: "nota" });
  await req("changes", { type: "task", id: solo.id, version: 1, data: { archived: true } });

  // Cursor for incremental polling.
  const all = await req("history", null, t);
  const cursor = all[0].seq;
  expect(await req("history?since=" + cursor, null, t)).toEqual([]);
  await req("log", { parent: modelar.id, text: "Segundo avanço" }, t);
  const fresh = await req("history?since=" + cursor, null, t);
  expect(fresh).toHaveLength(1);
  expect(fresh[0].seq).toBeGreaterThan(cursor);
  expect(await req("history?limit=2", null, t)).toHaveLength(2);

  // Weekly review.
  const review = await req("review?stale=1", null, t);
  expect(review.inbox.map((x) => x.id)).toEqual([tela.id]);
  expect(review.projects.map((x) => x.id)).toContain(vazio.id);
  expect(review.projects.map((x) => x.id)).not.toContain(orion.id);
  expect(review.projects.map((x) => x.id)).not.toContain(health.id);
  expect(review.overdue.map((x) => x.id)).toEqual([api.id]);
  expect(review.followUps.map((x) => x.id)).toEqual([api.id]);
  expect(review.upcoming.map((x) => x.id)).toEqual([modelar.id]);
  expect(review.blocked[0].task.id).toBe(modelar.id);
  expect(review.blocked[0].affects.map((x) => x.id).sort()).toEqual([api.id, tela.id].sort());
  expect(JSON.stringify(review)).not.toContain("Exame anual");
  expect(review.lastReview).toBeNull();
  await req("review/done", {});
  expect((await req("review")).lastReview).toBeTruthy();
  await req("review/done", {}, t, 403);

  // iCal feed: scoped, private areas excluded unless chosen, revocable.
  const feed = await req("feeds/new", { name: "Produto", spaces: [space.id] });
  const ics = await app.request(feed.path);
  expect(ics.headers.get("content-type")).toContain("text/calendar");
  const body = await ics.text();
  expect(body).toContain("BEGIN:VCALENDAR");
  expect(body).toContain("SUMMARY:API de reservas");
  expect(body).toContain("DTSTART;VALUE=DATE:" + shift(day, -1).replaceAll("-", ""));
  expect(body).toContain("DTSTART:" + day.replaceAll("-", "") + "T130000Z");
  expect(body).not.toContain("Exame anual");
  expect(body.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  const withPrivate = await req("feeds/new", { name: "Tudo", spaces: [space.id], private: true });
  expect(await (await app.request(withPrivate.path)).text()).toContain("Exame anual");
  await req("feeds/new", { name: "x", spaces: [orion.id] }, "", 404);
  await req("feeds/" + feed.id + "/revoke", {});
  expect((await app.request(feed.path)).status).toBe(404);
  expect((await app.request("/cal/qualquer.ics")).status).toBe(404);
  expect((await req("feeds")).find((f) => f.id === feed.id).revoked).toBe(true);

  // CSV import: one transaction, row errors abort everything, undo in bulk.
  const col = await make("collection", {
    title: "Backlog",
    parent: orion.id,
    fields: [{ name: "Pontos", type: "número" }],
  });
  const bad = await req(
    "import",
    { collection: col.id, rows: [{ title: "Ok" }, { title: "Ruim", extra: { Inexistente: 1 } }] },
    "",
    422,
  );
  expect(bad.error).toMatch(/^Linha 2/);
  expect((await req("records?type=task")).some((x) => x.title === "Ok")).toBe(false);
  const done = await req("import", {
    collection: col.id,
    rows: [
      { title: "Importada 1", status: "Concluído", extra: { Pontos: 3 } },
      { title: "Importada 2", owner: "Bruno", due: day },
      { title: "Importada 3" },
    ],
  });
  expect(done.count).toBe(3);
  const imported = (await req("records?type=task")).filter((x) => x.title.startsWith("Importada"));
  expect(imported.every((x) => x.collection === col.id && x.parent === orion.id)).toBe(true);
  expect((await req("history"))[0]).toMatchObject({ action: "importou", count: 3 });
  await req("import", { collection: col.id, rows: [{ title: "x" }] }, t, 403);
  const edited = imported.find((x) => x.title === "Importada 3");
  await req("changes", { type: "task", id: edited.id, version: 1, data: { owner: "Carla" } });
  const undone = await req("import/" + done.batch + "/undo", {});
  expect(undone).toEqual({ archived: 2, kept: [edited.id] });
  const left = (await req("records?type=task")).filter((x) => x.title.startsWith("Importada") && !x.archived);
  expect(left.map((x) => x.id)).toEqual([edited.id]);

  // Skill bundle and OpenAPI contract.
  const skill = await req("skill", null, t);
  expect(skill.files["SKILL.md"]).toContain("name: sapucahy");
  expect(Object.keys(skill.files)).toContain("references/api.md");
  const spec = await req("openapi.json", null, t);
  expect(spec.info.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(spec.security).toEqual([{ bearer: [] }]);
  expect(spec.paths["/api/v1/review"].get.responses[200].content["application/json"].schema.properties.blocked).toBeTruthy();
  expect(spec.paths["/api/v1/history"].get.parameters.map((p) => p.name)).toContain("since");
  expect(spec.paths["/api/v1/log"].post.requestBody).toBeTruthy();
  s.db.close();
}, 30000);
