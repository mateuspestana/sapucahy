import { test, expect } from "vitest";
import { create } from "./server.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { token } from "./store.mjs";
test("fluxo completo e permissões", async () => {
  const code = token(),
    { app, s } = create(mkdtempSync(join(tmpdir(), "planner-")), code);
  let cookie = "";
  async function req(url, b = null, auth = "", status = 200, key = "") {
    const res = await app.request("/api/v1/" + url, {
      method: b ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:3111",
        ...(auth
          ? { Authorization: "Bearer " + auth, "X-Model": "Test" }
          : { Cookie: cookie }),
        "Idempotency-Key": key,
      },
      body: b ? JSON.stringify(b) : undefined,
    });
    const body = await res.json();
    expect(res.status, url + " " + JSON.stringify(body).slice(0, 200)).toBe(
      status,
    );
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return body;
  }
  await req("records", null, "", 401);
  await req("login", { code, password: token() });
  const make = (type, data) => req("changes", { type, data });
  const space = await make("space", { title: "Softwares", color: "#998811" });
  const project = await make("project", { title: "Orion", parent: space.id });
  const sub = await make("project", { title: "Coleta", parent: project.id });
  await req(
    "changes",
    { type: "project", id: project.id, version: 1, data: { parent: sub.id } },
    "",
    422,
  );
  const col = await make("collection", {
    title: "Base",
    parent: project.id,
    fields: [{ name: "ok", type: "checkbox" }],
  });
  const task = await make("task", {
    title: "Revisar",
    parent: sub.id,
    collection: col.id,
    extra: { ok: true },
    status: "A fazer",
    due: "2026-12-20",
  });
  expect(task.status).toBe("A fazer");
  const block = await make("block", {
    parent: task.id,
    start: "2026-12-17T10:00:00Z",
    end: "2026-12-17T11:00:00Z",
  });
  await req("changes", {
    type: "block",
    id: block.id,
    version: 1,
    data: { end: "2026-12-17T12:00:00Z" },
  });
  const health = await make("project", { title: "Saúde", parent: space.id });
  const secret = await make("task", {
    title: "ultrasecreto",
    parent: health.id,
    status: "A fazer",
  });
  await make("link", { parent: task.id, target: secret.id, relation: "gera" });
  const agent = await req("agents/new", {
    name: "Teste",
    grants: { [space.id]: ["read", "suggest"] },
  });
  const a = agent.token;
  for (let path of [
    "records",
    "records?q=ultrasecreto",
    "history",
    "graph/" + task.id,
    "export/" + space.id,
    "context/" + space.id,
  ]) {
    const result = JSON.stringify(await req(path, null, a));
    for (let k of [health.id, secret.id, "ultrasecreto"])
      expect(result).not.toContain(k);
  }
  expect((await req("context/" + space.id, null, a)).tasks[0].due).toBe(
    task.due,
  );
  await req("graph/" + secret.id, null, a, 404);
  const b = {
    id: task.id,
    version: 1,
    type: "task",
    data: { status: "Concluído" },
  };
  await req("changes", b, a, 404);
  const p = await req("propose", b, a, 200, "unique");
  expect((await req("propose", b, a, 200, "unique")).id).toBe(p.id);
  const stale = await req("propose", b, a);
  await req("decision/" + p.id, { approve: true });
  await req("decision/" + stale.id, { approve: true }, "", 409);
  const event = (await req("history", null, a))[0];
  expect(event.approval.suggested.model).toBe("Test");
  expect((await req("undo/" + event.seq, {})).status).toBe("A fazer");
  await req("undo/" + event.seq, {}, "", 409);
  await req("agents/" + agent.id + "/revoke", {});
  await req("records", null, a, 401);
  expect((await req("openapi.json")).paths).toBeTruthy();
  const writer = await req("agents/new", {
    name: "Direto",
    grants: { [space.id]: ["read", "write"] },
  });
  const input = {
    type: "task",
    data: { title: "Nota", parent: project.id, status: "A fazer" },
  };
  const created = await req("changes", input, writer.token, 200, "capture");
  expect(
    (await req("changes", input, writer.token, 200, "capture")).id,
  ).toEqual(created.id);
  expect((await req("history?item=" + created.id))[0].actor.id).toBe(writer.id);
  await req(
    "changes",
    { ...input, data: { ...input.data, parent: health.id } },
    writer.token,
    404,
  );
  await req(
    "changes",
    {
      type: "link",
      data: { parent: created.id, target: secret.id, relation: "gera" },
    },
    writer.token,
    404,
  );
  await req(
    "changes",
    { type: "project", id: project.id, version: 1, data: { private: false } },
    writer.token,
    403,
  );
  const protectedSpace = await make("space", {
    title: "Pessoal",
    color: "#cceeee",
  });
  await req("export/" + protectedSpace.id, null, writer.token, 404);
  const priority = { ...input.data, priority: "2026-12-19" };
  for (let i = 0; i < 3; i++) await make("task", priority);
  await req("changes", { ...input, data: priority }, "", 422);
  expect(() => s.run("DELETE FROM events")).toThrow();
  expect(s.one("PRAGMA integrity_check").integrity_check).toBe("ok");
  s.db.close();
});
test("arquivar ficha leva os blocos junto e o desfazer restaura", async () => {
  const code = token(),
    { app, s } = create(mkdtempSync(join(tmpdir(), "planner-")), code);
  let cookie = "";
  async function req(url, b = null, status = 200) {
    const res = await app.request("/api/v1/" + url, {
      method: b ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:3111",
        Cookie: cookie,
      },
      body: b ? JSON.stringify(b) : undefined,
    });
    const body = await res.json();
    expect(res.status, url + " " + JSON.stringify(body).slice(0, 200)).toBe(
      status,
    );
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return body;
  }
  await req("login", { code, password: token() });
  const make = (type, data) => req("changes", { type, data });
  const space = await make("space", { title: "Casa", color: "#336699" });
  const task = await make("task", {
    title: "Consulta",
    parent: space.id,
    status: "A fazer",
    due: "2026-12-29",
  });
  const block = await make("block", {
    parent: task.id,
    start: "2026-12-29T18:00:00Z",
    end: "2026-12-29T19:00:00Z",
  });
  const other = await make("task", {
    title: "Depois",
    parent: space.id,
    status: "A fazer",
  });
  const link = await make("link", {
    parent: other.id,
    target: task.id,
    relation: "depende de",
  });
  const archive = (x) => ({
    id: x.id,
    type: x.type,
    version: s.records().get(x.id).version,
    data: { archived: true },
  });
  await req("changes", archive(task), 409);
  await req("changes", archive(link));
  expect((await req("changes", archive(task))).archived).toBe(true);
  expect(s.records().get(block.id).archived).toBe(true);
  const event = (await req("history"))[0];
  expect(event.cascaded).toEqual([block.id]);
  expect((await req("undo/" + event.seq, {})).archived).toBeUndefined();
  expect(s.records().get(task.id).archived).toBeUndefined();
  expect(s.records().get(block.id).archived).toBeUndefined();
});
