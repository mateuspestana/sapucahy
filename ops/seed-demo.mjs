#!/usr/bin/env node
// Cria uma base de demonstração com dados fictícios.
// Uso: npm run seed:demo -- [PASTA] [LÍNGUA]   (padrão: data-demo pt)
// LÍNGUA: pt, en, es, fr, it, la, ru ou zh (textos da demonstração).
// Depois: DATA=PASTA npm start  e entre com a senha impressa.
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { create } from "../server.mjs";
import { seedDemo } from "../demo.mjs";
import { CODES } from "../locale.mjs";

const dir = process.argv[2] || "data-demo";
const lang = process.argv[3] || "pt";
if (!CODES.includes(lang)) {
  console.error("Língua inválida. Use: " + CODES.join(", "));
  process.exit(1);
}
if (existsSync(dir + "/planner.sqlite")) {
  console.error(`${dir} já tem uma base. Escolha outra pasta.`);
  process.exit(1);
}
const password = process.env.DEMO_PASSWORD || "demo-" + randomBytes(6).toString("hex");
const code = randomBytes(16).toString("hex");
const { app, s } = create(dir, code);
const origin = process.env.ORIGIN || "http://127.0.0.1:" + (process.env.PORT || 3111);
let cookie = "";
async function post(route, body, token) {
  const res = await app.request("/api/v1/" + route, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(token ? { Authorization: "Bearer " + token, "X-Client": "Claude Code", "X-Model": "Modelo de exemplo" } : { Cookie: cookie }),
    },
    body: JSON.stringify(body),
  });
  const out = await res.json();
  if (!res.ok) throw Error(route + ": " + out.error);
  if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
  return out;
}
await post("login", { code, password });
const demo = await seedDemo(post, lang);
s.db.close();
console.log(`Base de demonstração criada em ${dir}.
Senha do dono: ${password}
Token do agente "Assistente de código": ${demo.assistant.token}
Rode: DATA=${dir} npm start`);
