// README screenshots in every interface language, with fictitious data only.
// Requires `npm run build`. Usage: node ops/screenshots.mjs [pt en ...]
// Writes docs/screenshots/<language>/*.png. CHROMIUM_PATH points to a system
// Chromium; without it Playwright's own is used.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { serve } from "@hono/node-server";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { create } from "../server.mjs";
import { token } from "../store.mjs";
import { seedDemo, CAPTURE_EXAMPLE } from "../demo.mjs";
import { describeDay } from "../capture.mjs";
import { shift } from "../recurrence.mjs";
import { CODES, tagOf } from "../locale.mjs";
import { MESSAGES } from "../messages.mjs";

const port = Number(process.env.PORT || 3111); // server.mjs derives the allowed Origin from PORT
const url = "http://127.0.0.1:" + port;
const langs = process.argv.slice(2).length ? process.argv.slice(2) : CODES;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

async function shoot(lang) {
  const col = CODES.indexOf(lang);
  assert.ok(col >= 0, "língua desconhecida: " + lang);
  const L = (key) => {
    const row = MESSAGES.find((r) => r[0] === key);
    assert.ok(row, "sem tradução: " + key);
    return row[col];
  };
  // Interface strings that must not leak in Portuguese into other languages.
  const leaks =
    lang === "pt"
      ? []
      : MESSAGES.map((r) => r[0]).filter(
          (k) => k.length >= 8 && k.includes(" ") && !k.includes("{") && !MESSAGES.some((r) => r[col].includes(k)),
        );
  const dir = join("docs/screenshots", lang);
  mkdirSync(dir, { recursive: true });
  const code = token(),
    pass = token();
  const { app, s } = create(mkdtempSync(join(tmpdir(), "sapucahy-shots-")), code, { owner: "Lia" });
  const server = serve({ fetch: app.fetch, hostname: "127.0.0.1", port });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: tagOf(lang) });
  await context.addInitScript((code) => localStorage.setItem("sapucahy-lang", code), lang);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("401") && errors.push(m.text()));
  try {
    await page.goto(url);
    await page.locator("[name=code]").fill(code);
    await page.locator("[name=password]").fill(pass);
    await page.getByRole("button", { name: L("Criar minha conta"), exact: true }).click();
    await page.getByText(L("Onde vamos começar?")).waitFor();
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
    const demo = await seedDemo(post, lang);
    const { day, orion, modelar } = demo;
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.lang), tagOf(lang));

    const open = async (hash, heading) => {
      await page.goto(url + "/#" + encodeURIComponent(hash));
      await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
    };
    const tab = (name) => page.locator("article nav").getByRole("button", { name: L(name), exact: true }).click();
    const snap = async (name, axe = false) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(dir, name + ".png") });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
        false,
        "rolagem horizontal em " + lang + "/" + name,
      );
      const text = await page.evaluate(() => document.body.innerText);
      const leaked = leaks.filter((k) => text.includes(k));
      assert.deepEqual(leaked, [], "texto em português em " + lang + "/" + name);
      if (axe) {
        const violations = (await new AxeBuilder({ page }).analyze()).violations;
        assert.deepEqual(
          violations.filter((v) => ["critical", "serious"].includes(v.impact)).map((v) => v.id),
          [],
          "axe " + lang + "/" + name,
        );
      }
    };

    await page.emulateMedia({ colorScheme: "light" });
    await open("Hoje", L("Hoje"));
    await snap("hoje-light-1366", true);

    await open("Revisão", L("Revisão"));
    await page.locator(".steps").waitFor();
    await snap("revisao-light-1366", true);

    await open(orion.id, "Orion");
    await tab("Quadro");
    await page.locator(".card").filter({ hasText: modelar.title }).getByRole("button", { name: modelar.title, exact: true }).click();
    await page.locator("dialog .log").first().waitFor();
    await snap("ficha-light-1366");
    await page.getByRole("button", { name: L("Fechar"), exact: true }).first().click();
    await page.locator("dialog").waitFor({ state: "hidden" });

    await open("Hoje", L("Hoje"));
    await page.getByRole("heading", { level: 1, name: L("Hoje") }).click();
    await page.keyboard.press("c");
    await page.getByLabel(L("O que precisa ser feito?")).fill(CAPTURE_EXAMPLE[lang]);
    await page.locator(".chips").getByText(describeDay(shift(day, 1), day, lang)).waitFor();
    await snap("captura-light-1366");
    await page.keyboard.press("Escape");

    await page.emulateMedia({ colorScheme: "dark" });
    await open(orion.id, "Orion");
    await tab("Quadro");
    await page.locator(".board .card").first().waitFor();
    await snap("quadro-dark-1366", true);

    await open("Mapa", L("Mapa"));
    await page.locator(".react-flow__node").filter({ hasText: demo.api.title }).click();
    await page.locator(".mapBar").waitFor();
    await page.waitForTimeout(450);
    await snap("grafo-dark-1366", true);

    await page.setViewportSize({ width: 390, height: 844 });
    await open("Hoje", L("Hoje"));
    await snap("hoje-dark-390");

    assert.deepEqual(errors, [], "erros no navegador em " + lang);
    console.log(lang, "ok");
  } finally {
    await context.close();
    await new Promise((done) => server.close(done));
    s.db.close();
  }
}

try {
  for (const lang of langs) await shoot(lang);
} finally {
  await browser.close();
}
