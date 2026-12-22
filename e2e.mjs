// End-to-end test in a real browser, with fictitious data only.
// Requires `npm run build` and `ops/package.sh` (installs the CLI under reports/).
// CHROMIUM_PATH points to a system Chromium; without it Playwright's own is used.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { serve } from "@hono/node-server";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import assert from "node:assert/strict";
import { create } from "./server.mjs";
import { token } from "./store.mjs";
import { seedDemo } from "./demo.mjs";
import { shift } from "./recurrence.mjs";

const port = Number(process.env.PORT || 3111); // server.mjs derives the allowed Origin from PORT
const url = "http://127.0.0.1:" + port,
  code = token(),
  pass = token();
const shots = process.env.SHOTS || "reports";
const { app, s } = create(mkdtempSync(join(tmpdir(), "sapucahy-e2e-")), code, { owner: "Lia" });
const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port });
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const run = promisify(execFile);
try {
  mkdirSync(shots, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "pt-BR" });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => m.type() === "error" && !m.text().includes("401") && errors.push(m.text()));
  const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
  const closed = () => page.locator("dialog").waitFor({ state: "hidden" });

  await page.goto(url);
  await page.locator("[name=code]").fill(code);
  await page.locator("[name=password]").fill(pass);
  await click("Criar minha conta");
  await page.getByText("Onde vamos começar?").waitFor();
  await page.screenshot({ path: shots + "/boas-vindas.png" });

  const post = async (route, data, bearer) => {
    const response = await context.request.post(url + "/api/v1/" + route, {
      data,
      headers: bearer
        ? { Authorization: "Bearer " + bearer, "X-Client": "Claude Code", "X-Model": "Modelo de exemplo" }
        : { origin: url },
    });
    const body = await response.json();
    assert.ok(response.ok(), route + " " + JSON.stringify(body));
    return body;
  };
  const get = async (route) => (await context.request.get(url + "/api/v1/" + route)).json();
  const demo = await seedDemo(post);
  const { day, orion, backlog, modelar, checkout, assistant } = demo;

  // CLI and skill as installed by ops/package.sh, talking to this server.
  const installed = readFileSync("reports/cli-path", "utf8").trim();
  const env = {
    ...process.env,
    XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), "sapucahy-cfg-")),
    PATH: installed + "/.bin:" + process.env.PATH,
    SAPUCAHY_URL: url,
    SAPUCAHY_TOKEN: assistant.token,
    SAPUCAHY_CLIENT: "Claude Code",
    SAPUCAHY_MODEL: "Modelo de exemplo",
  };
  await run(installed + "/sapucahy/skills/sapucahy/scripts/check-connection.sh", [], { env });
  const cli = async (...args) =>
    JSON.parse((await run(installed + "/.bin/sapucahy", [...args, "--json"], { env })).stdout);
  assert.ok((await cli("context", "--project", "Orion")).tasks.length >= 5);
  await cli("log", modelar.id, "Horários recorrentes resolvidos com **regra semanal**.");
  // Archiving a commitment via CLI is a proposal; approving it takes the time block along.
  const consulta = await post("changes", { type: "task", data: { title: "Consulta de exemplo", parent: orion.id, status: "A fazer", due: day } });
  const slot = await post("changes", {
    type: "block",
    data: { parent: consulta.id, start: day + "T18:00:00Z", end: day + "T19:00:00Z" },
  });
  const proposal = await cli("archive", consulta.id);
  await post("decision/" + proposal.id, { approve: true });
  const after = Object.fromEntries((await get("records")).map((r) => [r.id, r]));
  assert.ok(after[consulta.id].archived && after[slot.id].archived, "archive não levou o bloco");
  console.log("CLI e skill OK");

  await page.reload();
  await page.getByRole("heading", { level: 1, name: "Hoje" }).waitFor();

  // Próximos passos de um Space misturam os projetos e seguem o prazo.
  await page.goto(url + "/#" + demo.produto.id);
  await page.locator("article nav").getByRole("button", { name: "Próximos passos", exact: true }).click();
  await page.locator("[data-row]").first().waitFor();
  const dueOf = Object.fromEntries((await get("records")).map((r) => [r.id, r.due || "9999"]));
  const shown = await page.locator("[data-row]").evaluateAll((rows) => rows.map((r) => r.dataset.row));
  const dues = shown.map((id) => dueOf[id]);
  assert.ok(dues.length > 3, "Próximos passos vazio");
  assert.deepEqual(dues, [...dues].sort(), "Próximos passos fora da ordem de prazo: " + dues.join(" "));

  // Retomar (Hoje): as fichas mexidas por último, em ordem de prazo.
  await page.goto(url + "/#Hoje");
  await page.getByRole("heading", { level: 2, name: "Retomar" }).waitFor();
  const resume = await page.evaluate(() => {
    const h = [...document.querySelectorAll("h2")].find((x) => x.textContent === "Retomar");
    const ids = [];
    for (let e = h.nextElementSibling; e && e.tagName !== "H2"; e = e.nextElementSibling)
      e.querySelectorAll("[data-row]").forEach((r) => ids.push(r.dataset.row)), e.dataset.row && ids.push(e.dataset.row);
    return ids;
  });
  const resumeDues = resume.map((id) => dueOf[id]);
  assert.ok(resumeDues.length > 3, "Retomar vazio");
  assert.deepEqual(resumeDues, [...resumeDues].sort(), "Retomar fora da ordem de prazo: " + resumeDues.join(" "));

  // Ficha: o que ela espera e o que libera, e ligar outra pelo nome.
  await page.goto(url + "/#" + orion.id);
  await page.locator("article nav").getByRole("button", { name: "Quadro", exact: true }).click();
  await page.locator(".card").filter({ hasText: demo.api.title }).getByRole("button", { name: demo.api.title, exact: true }).click();
  const deps = page.locator("dialog .deps");
  await deps.locator(".chain").waitFor();
  assert.ok((await deps.locator(".chain > div").first().textContent()).includes(modelar.title), "Espera por sem a modelagem");
  assert.ok((await deps.locator(".chain > div").last().textContent()).includes(checkout.title), "Libera sem o checkout");
  await deps.getByLabel("Tipo de ligação").selectOption("libera");
  await deps.getByRole("combobox", { name: "Buscar ficha para ligar" }).fill(demo.pix.title);
  await deps.getByRole("listbox").getByRole("option").first().waitFor();
  await page.keyboard.press("Enter");
  await deps.locator(".chain > div").last().getByText(demo.pix.title).waitFor();
  await deps.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.screenshot({ path: shots + "/ficha-deps-light-1366.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await deps.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.screenshot({ path: shots + "/ficha-deps-light-390.png" });
  await page.setViewportSize({ width: 1366, height: 900 });
  const made = (await get("records")).find((r) => r.type === "link" && !r.archived && r.parent === demo.pix.id && r.target === demo.api.id);
  assert.equal(made?.relation, "depende de", "ligação criada pela ficha");
  await deps.getByRole("button", { name: "Remover ligação com “" + demo.pix.title + "”" }).click();
  await deps.locator(".chain > div").last().getByText(demo.pix.title).waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Fechar", exact: true }).first().click();
  await closed();

  // Grafo do Space: junta os projetos e diz de qual projeto é cada ficha.
  await page.goto(url + "/#" + demo.produto.id);
  await page.locator("article nav").getByRole("button", { name: "Grafo", exact: true }).click();
  await page.locator(".react-flow__node").first().waitFor();
  assert.ok((await page.locator(".react-flow__node").count()) >= 6, "grafo do Space incompleto");
  await page.locator(".node .where").first().waitFor();

  // Mapa geral: clicar destaca a cadeia e resume o que vem antes e depois.
  await page.goto(url + "/#Mapa");
  await page.getByRole("heading", { level: 1, name: "Mapa", exact: true }).waitFor();
  await page.locator(".react-flow__node").filter({ hasText: demo.api.title }).click();
  await page.locator(".mapBar").getByText("Antes dela: 1 · Depois dela: 3").waitFor();
  assert.ok((await page.locator(".node.dim").count()) > 0, "mapa sem destaque da cadeia");

  // Screens in both themes and both widths.
  const screens = [
    ["hoje", "Hoje"],
    ["quadro", orion.id, "Quadro"],
    ["grafo", orion.id, "Grafo"],
    ["resumo", orion.id, "Resumo"],
    ["tabela", backlog.id, "Tabela"],
    ["calendario", orion.id, "Calendário"],
    ["revisao", "Revisão"],
    ["mapa", "Mapa"],
    ["grafo-space", demo.produto.id, "Grafo"],
    ["entrada", "Entrada"],
    ["dias", "Próximos dias"],
    ["responsavel", "Na mão de quem?"],
    ["sugestoes", "Sugestões"],
    ["historico", "Histórico"],
    ["agentes", "Agentes"],
  ];
  const titleOf = (hash) =>
    hash === orion.id ? "Orion" : hash === backlog.id ? "Backlog" : hash === demo.produto.id ? demo.produto.title : hash;
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [width, height] of [
      [1366, 900],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      for (const [name, hash, tab] of screens) {
        await page.goto(url + "/#" + encodeURIComponent(hash));
        await page.getByRole("heading", { level: 1, name: titleOf(hash), exact: true }).waitFor();
        if (tab) await page.locator("article nav").getByRole("button", { name: tab, exact: true }).click();
        if (["grafo", "grafo-space", "mapa"].includes(name)) await page.locator(".react-flow__node").first().waitFor();
        if (name === "revisao") await page.locator(".steps").waitFor();
        await page.waitForTimeout(220);
        await page.screenshot({ path: `${shots}/${name}-${scheme}-${width}.png` });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
          false,
          "rolagem horizontal em " + name + " " + width,
        );
        if (["hoje", "quadro", "revisao"].includes(name) && width === 1366) {
          const violations = (await new AxeBuilder({ page }).analyze()).violations;
          console.log("axe", name, scheme, JSON.stringify(violations.map((v) => [v.id, v.impact, v.nodes.map((n) => n.html.slice(0, 160))])));
          assert.deepEqual(violations.filter((v) => ["critical", "serious"].includes(v.impact)).map((v) => v.id), [], name + " " + scheme);
        }
      }
    }
  }
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1366, height: 900 });

  // Approve the agent's proposal; history shows who suggested and who approved.
  await page.goto(url + "/#" + encodeURIComponent("Sugestões"));
  await click("Aprovar");
  await page.getByText("Nenhuma sugestão pendente.").waitFor();
  await page.goto(url + "/#" + encodeURIComponent("Histórico"));
  await page.getByText("Sugeriu · Lia aprovou").first().waitFor();

  // Board: change status through the chip menu.
  await page.goto(url + "/#" + orion.id);
  await page.locator("article nav").getByRole("button", { name: "Quadro", exact: true }).click();
  const card = page.locator(".card").filter({ hasText: "Tela de checkout" });
  await card.getByRole("button", { name: /Status de Tela de checkout/ }).click();
  await page.getByRole("menuitemradio", { name: "Em andamento" }).click();
  await page.locator(".board section[aria-label='Em andamento']").getByText("Tela de checkout").waitFor();

  // Task sheet: updates from the agent render as Markdown.
  await page.locator(".card").filter({ hasText: "Modelar dados de reservas" }).getByRole("button", { name: "Modelar dados de reservas", exact: true }).click();
  await page.locator("dialog .log").getByText("regra semanal").waitFor();
  await page.locator("dialog .log strong", { hasText: "Assistente de código" }).first().waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + "/ficha-light-1366.png" });
  await click("Fechar");
  await closed();

  // Project graph: clicking a card lights up its chain; "Ver tudo" clears it.
  await page.locator("article nav").getByRole("button", { name: "Grafo", exact: true }).click();
  await page.locator(".react-flow__node").first().waitFor();
  assert.ok((await page.locator(".react-flow__node").count()) >= 3);
  await page.locator(".react-flow__node").filter({ hasText: demo.checkout.title }).click();
  await page.locator(".mapBar").getByText(/Antes dela: 2 · Depois dela: \d/).waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + "/grafo-cadeia-light-1366.png" });
  await page.locator(".mapBar").getByRole("button", { name: "Ver tudo" }).click();
  await page.locator(".mapBar").waitFor({ state: "detached" });

  // Natural-language capture with chips.
  await page.goto(url + "/#Hoje");
  await page.getByRole("heading", { level: 1, name: "Hoje" }).click();
  await page.keyboard.press("c");
  await page.getByLabel("O que precisa ser feito?").fill("Revisar contrato amanhã #Atlas @Bruno ! +pedir minuta");
  await page.locator(".chips").getByText("amanhã").waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + "/captura-light-1366.png" });
  await page.locator("dialog .primary").click();
  await closed();
  const captured = (await get("records?type=task&q=contrato")).find((t) => t.title === "Revisar contrato");
  assert.equal(captured.due, shift(day, 1));
  assert.equal(captured.owner, "Bruno");
  assert.equal(captured.next, "pedir minuta");
  assert.equal(captured.parent, demo.atlas.id);

  // Command palette navigation and shortcut help.
  await page.keyboard.press("Control+k");
  await page.getByLabel("Buscar ou executar um comando").fill("revisao");
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + "/paleta-light-1366.png" });
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { level: 1, name: "Revisão" }).waitFor();
  await page.keyboard.press("?");
  await page.getByRole("heading", { name: "Atalhos de teclado" }).waitFor();
  await page.keyboard.press("Escape");

  // Weekly review: walk to the end and conclude.
  for (let i = 0; i < 6; i++) await click("Próxima etapa");
  await page.getByText("Segura").first().waitFor();
  await page.getByRole("button", { name: /Concluir revisão/ }).click();
  await page.getByText(/Última revisão em/).waitFor();

  // Keyboard: J focuses the first row, X concludes it.
  await page.goto(url + "/#Entrada");
  await page.getByRole("heading", { level: 1, name: "Entrada" }).click();
  const firstInbox = await page.locator("main [data-row]").first().getAttribute("data-row");
  await page.keyboard.press("j");
  await page.keyboard.press("x");
  await page.waitForFunction(
    async (id) => (await (await fetch("/api/v1/records/" + id)).json()).status === "Concluído",
    firstInbox,
  );

  // CSV import into the Backlog collection, then undo.
  await page.goto(url + "/#" + backlog.id);
  await page.getByRole("heading", { level: 1, name: "Backlog" }).waitFor();
  await click("Importar CSV");
  await page.locator("input[type=file]").setInputFiles({
    name: "exportacao.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Name,Status,Assignee,Due Date,Estimativa\n" +
        "Testar reembolso,In progress,Carla,2027-01-04,2\n" +
        '"Revisar termos, versão 2",Done,Ana,04/01/2027,1\n' +
        "Medir tempo de carga,Not started,,January 8 2027,3\n",
    ),
  });
  await page.getByText("exportacao.csv · 3 linhas").waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: shots + "/importar-light-1366.png" });
  await click("Importar 3 fichas");
  await page.getByText("3 fichas entraram em Backlog").waitFor();
  const imported = (await get("records?type=task")).filter((t) => ["Testar reembolso", "Revisar termos, versão 2", "Medir tempo de carga"].includes(t.title));
  assert.equal(imported.length, 3);
  assert.deepEqual(imported.map((t) => t.status).sort(), ["A fazer", "Concluído", "Em andamento"]);
  assert.equal(imported.find((t) => t.title === "Testar reembolso").extra.Estimativa, 2);
  await click("Desfazer importação");
  await page.getByText("3 fichas arquivadas").waitFor();
  await click("Fechar");

  // Table: status chip + inline checklist, filter by status.
  await page.locator("article nav").getByRole("button", { name: "Tabela", exact: true }).click();
  const row = page.locator("tbody tr").filter({ hasText: "Modelar dados de reservas" });
  await row.getByRole("button", { name: /Status de Modelar dados/ }).click();
  await page.getByRole("menuitemradio", { name: "Bloqueado" }).click();
  await page.getByLabel("Filtrar por status").selectOption("Bloqueado");
  await row.getByText("Checklist · 2 de 3").click();
  await row.getByLabel("Horários recorrentes").check();
  await row.getByText("Checklist · 3 de 3").waitFor();
  assert.equal((await cli("tasks", "list", "--status", "Bloqueado")).length, 2);

  // Theme toggle pins the scheme.
  await page.getByRole("button", { name: /^Tema:/ }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
  await page.getByRole("button", { name: /^Tema:/ }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");

  // Calendar recurrence projections and the iCal feed.
  const owner = await get("occurrences?from=" + day + "&to=" + shift(day, 4));
  assert.ok(owner.some((o) => o.title === "Regar as mudas"));
  const feed = await post("feeds/new", { name: "Planner", spaces: [demo.produto.id] });
  const ics = await (await context.request.get(url + feed.path)).text();
  assert.ok(ics.includes("BEGIN:VCALENDAR") && ics.includes("SUMMARY:Lançar beta fechado"));
  assert.ok(!ics.includes("exame de rotina"));

  assert.deepEqual(errors, []);
  console.log("UI + CLI OK");
} finally {
  await browser.close();
  server.close();
  s.db.close();
}
