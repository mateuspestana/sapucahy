import { test, expect } from "vitest";
import { create } from "./server.mjs";
import { apply, advance, token } from "./store.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dates, nextDue, localDay, shift } from "./recurrence.mjs";

const rule = { mode: "completion", frequency: "monthly", interval: 1 };
test("mantém o dia original, ano bissexto, limites e intervalos", () => {
  expect(
    dates({ due: "2028-01-31", repeat: rule }, "2028-02-01", "2028-04-30"),
  ).toEqual(["2028-02-29", "2028-03-31", "2028-04-30"]);
  expect(
    dates(
      { due: "2028-02-29", repeat: { ...rule, frequency: "yearly" } },
      "2029-01-01",
      "2032-12-31",
    ),
  ).toEqual(["2029-02-28", "2030-02-28", "2031-02-28", "2032-02-29"]);
  expect(
    dates(
      {
        due: "2026-12-07",
        repeat: {
          ...rule,
          frequency: "weekly",
          interval: 2,
          until: "2027-01-04",
        },
      },
      "2026-12-01",
      "2027-02-01",
    ),
  ).toEqual(["2026-12-21", "2027-01-04"]);
  expect(
    nextDue({ due: "2027-03-01", repeat: { ...rule, until: "2027-03-31" } }),
  ).toBeNull();
});
async function setup() {
  const code = token(),
    { app, s } = create(mkdtempSync(join(tmpdir(), "sapucahy-recurrence-")), code);
  let cookie = "";
  async function api(route, data, status = 200, auth) {
    const res = await app.request("/api/v1/" + route, {
      method: data ? "POST" : "GET",
      headers: {
        Origin: "http://127.0.0.1:3111",
        ...(auth ? { Authorization: "Bearer " + auth } : { Cookie: cookie }),
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    const body = await res.json();
    expect(res.status, route + JSON.stringify(body).slice(0, 100)).toBe(status);
    return body;
  }
  await api("login", { password: token(), code });
  const root = await api("changes", {
    type: "space",
    data: { title: "Projetos", color: "#998877" },
  });
  const task = {
    parent: root.id,
    status: "A fazer",
    title: "Revisão",
    due: "2027-01-31",
    repeat: rule,
  };
  const change = (x, data) => ({
    type: "task",
    id: x?.id,
    version: x?.version,
    data,
  });
  return { api, s, task, change };
}
test("conclusão, aprovação, reabertura, desfazer e conflitos", async () => {
  const { api, s, task, change } = await setup();
  await api("changes", change(null, { ...task, due: "" }), 422);
  const original = await api("changes", change(null, task));
  const agent = await api("agents/new", {
    name: "Teste",
    grants: { [task.parent]: ["read", "suggest"] },
  });
  const finish = change(original, { status: "Concluído" });
  const p = await api("propose", finish, 200, agent.token);
  await api("decision/" + p.id, { approve: true });
  await api("changes", finish, 409);
  const event = (await api("history"))[0];
  const child = await api("records/" + event.generated);
  expect(child.due).toBe("2027-02-28");
  expect(child.status).toBe("A fazer");
  const reset = await api("undo/" + event.seq, {});
  expect(reset.repeat.mode).toBe("completion");
  expect((await api("records/" + child.id)).archived).toBe(true);
  const finished = await api("changes", change(reset, { status: "Concluído" }));
  const again = (await api("history"))[0];
  const second = await api("records/" + again.generated);
  await api("changes", change(second, { status: "Concluído" }));
  expect(
    (await api("records")).find((r) => r.due === "2027-03-31"),
  ).toBeTruthy();
  await api("undo/" + again.seq, {}, 409);
  expect(finished.repeat).toBeNull();
  s.db.close();
});
test("calendário independente, idempotência, privacidade e encerramento", async () => {
  const { api, s, task, change } = await setup();
  const due = localDay(),
    tomorrow = shift(due, 1);
  const root = await api(
    "changes",
    change(null, {
      ...task,
      due,
      repeat: { mode: "calendar", frequency: "daily", interval: 1 },
    }),
  );
  const range = "occurrences?from=" + due + "&to=" + shift(due, 7);
  const predictions = await api(range);
  expect(predictions).toHaveLength(7);
  const agent = await api("agents/new", { name: "Sem acesso", grants: {} });
  expect(await api(range, null, 200, agent.token)).toEqual([]);
  const b = { series: root.id, version: root.version, due: tomorrow };
  const child = await api("occurrences/materialize", b);
  expect((await api("occurrences/materialize", b)).id).toBe(child.id);
  advance(s, shift(due, 3));
  advance(s, shift(due, 3));
  expect(await api(range)).toHaveLength(4);
  expect((await api("records")).filter((r) => r.type === "task")).toHaveLength(
    4,
  );
  await api("changes", change(root, { repeat: null }));
  expect(await api(range)).toEqual([]);
  await api("occurrences/materialize", b, 409);
  s.db.close();
});
test("checklist independente, filtro de status, validação e recorrência", async () => {
  const { api, s, task, change } = await setup();
  const item = { text: "Conferir anexos", done: false };
  await api(
    "changes",
    change(null, { ...task, status: "Qualquer texto" }),
    422,
  );
  await api(
    "changes",
    change(null, { ...task, checklist: [{ text: " ", done: false }] }),
    422,
  );
  const a = await api("changes", change(null, { ...task, checklist: [item] }));
  const b = await api(
    "changes",
    change(a, { checklist: [{ ...item, done: true }] }),
  );
  expect(b.status).toBe("A fazer");
  expect(await api("records?type=task&status=A%20fazer")).toHaveLength(1);
  await api("changes", change(a, { status: "Bloqueado" }), 409);
  const c = await api("changes", change(b, { status: "Em revisão" }));
  expect((await api("records?status=Em%20revis%C3%A3o"))[0].id).toBe(a.id);
  await api("changes", change(c, { status: "Concluído" }));
  const next = await api("records?type=task&status=A%20fazer");
  expect(next[0].checklist).toEqual([item]);
  expect((await api("records/" + a.id)).checklist[0].done).toBe(true);
  await api("changes", change(next[0], { status: "Cancelado" }));
  expect((await api("context/" + task.parent)).tasks).toHaveLength(0);
  s.db.close();
});
