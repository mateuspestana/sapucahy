import { test, expect } from "vitest";
import { serve } from "@hono/node-server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync, readFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { create } from "./server.mjs";
import { token } from "./store.mjs";
import { localDay, shift } from "./recurrence.mjs";

const run = promisify(execFile);

test("CLI contra servidor efêmero", async () => {
  const code = token(),
    { app, s } = create(mkdtempSync(join(tmpdir(), "sapucahy-cli-")), code, { owner: "Lia" });
  const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port: 0 });
  await new Promise((r) => server.once("listening", r));
  const url = "http://127.0.0.1:" + server.address().port;
  try {
    let cookie = "";
    const owner = async (route, body) => {
      const res = await fetch(url + "/api/v1/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "http://127.0.0.1:3111", Cookie: cookie },
        body: JSON.stringify(body),
      });
      if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
      expect(res.ok, route).toBe(true);
      return res.json();
    };
    await owner("login", { code, password: token() });
    const make = (type, data) => owner("changes", { type, data });
    const day = localDay();
    const space = await make("space", { title: "Produto", color: "#3d7d63" });
    const orion = await make("project", { title: "Orion", parent: space.id });
    const task = await make("task", { title: "Modelar dados", parent: orion.id, status: "Em andamento", next: "Desenhar tabelas", priority: day, due: day });
    await make("block", { parent: task.id, start: day + "T15:00:00Z", end: day + "T16:00:00Z" });
    const agent = await owner("agents/new", { name: "Assistente", grants: { [space.id]: ["read", "suggest", "log"] } });

    const home = mkdtempSync(join(tmpdir(), "sapucahy-home-"));
    const env = { ...process.env, XDG_CONFIG_HOME: home, SAPUCAHY_TOKEN: agent.token, SAPUCAHY_MODEL: "Modelo Y" };
    delete env.SAPUCAHY_URL;
    delete env.SAPUCAHY_TOKEN_FILE;
    const cli = async (...args) => (await run("node", ["cli.mjs", ...args], { env })).stdout;
    const json = async (...args) => JSON.parse(await cli(...args, "--json"));

    expect(await cli("--version")).toMatch(/^\d+\.\d+\.\d+\n$/);
    expect(await cli("help")).toContain("capture");
    expect(await cli("help", "log")).toContain("sapucahy log ID");
    await expect(cli("whoami")).rejects.toThrow(/config set url/);
    await cli("config", "set", "url", url);
    expect(statSync(join(home, "sapucahy", "config.json")).mode & 0o777).toBe(0o600);
    expect((await json("config", "show")).url).toBe(url);
    await expect(cli("config", "set", "senha", "x")).rejects.toThrow(/Chave inválida/);

    expect((await json("whoami")).actor.name).toBe("Assistente");
    expect(await cli("projects", "list")).toContain("Orion");

    const today = await json("today");
    expect(today.priorities.map((t) => t.id)).toEqual([task.id]);
    expect(today.blocks[0].title).toBe("Modelar dados");
    expect((await json("next", "--project", "Orion")).map((t) => t.id)).toEqual([task.id]);

    const captured = await json("capture", "Revisar contrato amanhã #Orion @Bruno +pedir minuta");
    expect(captured.state).toBe("pendente");
    expect(captured.change.data).toMatchObject({
      title: "Revisar contrato",
      parent: orion.id,
      due: shift(day, 1),
      owner: "Bruno",
      next: "pedir minuta",
      inbox: true,
    });
    await expect(cli("capture", "Sem lugar")).rejects.toThrow(/Indique o projeto/);
    expect((await json("capture", "Texto #literal amanhã", "--raw", "--project", "Orion")).change.data.title).toBe("Texto #literal amanhã");

    const logged = await json("log", task.id, "Tabelas *principais* desenhadas");
    expect(logged).toMatchObject({ type: "update", parent: task.id });
    const cursor = (await json("history", "--limit", "1"))[0].seq;
    const done = await json("done", "Modelar dados");
    expect(done.change).toMatchObject({ id: task.id, version: 1, data: { status: "Concluído" } });
    expect((await json("history", "--since", String(cursor))).map((e) => e.action)).toEqual(["sugeriu"]);
    await expect(cli("update", task.id, "--status", "Bloqueado", "--direct")).rejects.toThrow(/404/);

    const review = await json("review");
    expect(review.projects).toEqual([]);
    expect(await cli("review")).toContain("blocked (0)");

    const skills = mkdtempSync(join(tmpdir(), "sapucahy-skills-"));
    const installed = await json("skill", "install", "--dir", skills);
    expect(readFileSync(join(installed.installed, "SKILL.md"), "utf8")).toContain("name: sapucahy");
    expect(statSync(join(installed.installed, "scripts/check-connection.sh")).mode & 0o111).toBeTruthy();
    await expect(cli("skill", "install", "--dir", skills)).rejects.toThrow(/--force/);
    expect(existsSync(join(skills, "sapucahy", "references", "workflows.md"))).toBe(true);
  } finally {
    server.close();
    s.db.close();
  }
}, 60000);
