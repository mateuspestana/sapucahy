#!/usr/bin/env node
// Sapucahy CLI: the agent-facing surface of the planner. Everything goes
// through the REST API with the agent's own token; there is no database access.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  chmodSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseCapture, CAPTURE_LANGS } from "./capture.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(readFileSync(join(here, "package.json"), "utf8")).version;
const STATUSES = ["A fazer", "Em andamento", "Aguardando", "Bloqueado", "Em revisão", "Concluído", "Cancelado"];
const isOpen = (r) => !["Concluído", "Cancelado"].includes(r.status);

const flags = {
  json: "boolean", pretty: "boolean", direct: "boolean", raw: "boolean",
  force: "boolean", help: "boolean", version: "boolean",
  space: "string", project: "string", status: "string", owner: "string",
  due: "string", next: "string", "record-version": "string", key: "string", q: "string",
  agent: "string", client: "string", model: "string", from: "string", to: "string",
  item: "string", data: "string", type: "string", collection: "string",
  since: "string", limit: "string", stale: "string", dir: "string", lang: "string",
};
// --version N is the record version (optimistic locking); --version alone
// prints the CLI version.
const argv = process.argv.slice(2).map((x, i, all) =>
  x === "--version" && /^\d+$/.test(all[i + 1] ?? "") ? "--record-version" : x,
);
const { positionals, values: v } = parseArgs({
  args: argv,
  allowPositionals: true,
  options: Object.fromEntries(Object.entries(flags).map(([k, type]) => [k, { type }])),
});
v.recordVersion = v["record-version"];
const [cmd, sub, arg, ...rest] = positionals;

// ---------- configuration ----------
const configDir = join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "sapucahy");
const configFile = join(configDir, "config.json");
const shown = configFile.startsWith(homedir()) ? "~" + configFile.slice(homedir().length) : configFile;
const KEYS = ["url", "tokenFile", "client", "model", "modelVersion", "lang"];
function readConfig() {
  try {
    return JSON.parse(readFileSync(configFile, "utf8"));
  } catch {
    return {};
  }
}
function settings() {
  const file = readConfig(),
    env = process.env;
  return {
    url: env.SAPUCAHY_URL || file.url,
    tokenFile: env.SAPUCAHY_TOKEN_FILE || file.tokenFile,
    token: env.SAPUCAHY_TOKEN,
    client: env.SAPUCAHY_CLIENT || file.client || "Sapucahy CLI",
    model: env.SAPUCAHY_MODEL || file.model || "",
    modelVersion: env.SAPUCAHY_MODEL_VERSION || file.modelVersion || "",
    lang: env.SAPUCAHY_LANG || file.lang || "pt",
  };
}

function captureLang() {
  const code = v.lang || settings().lang;
  if (!CAPTURE_LANGS.includes(code)) throw Error("Língua inválida. Use: " + CAPTURE_LANGS.join(", "));
  return code;
}

// ---------- HTTP ----------
async function api(route, body) {
  const cfg = settings();
  if (!cfg.url)
    throw Error("Defina o endereço: sapucahy config set url https://seu-servidor (ou SAPUCAHY_URL).");
  const url = new URL(cfg.url);
  if (url.protocol !== "https:" && !["127.0.0.1", "localhost", "::1"].includes(url.hostname))
    throw Error("Use HTTPS fora de localhost.");
  const token =
    cfg.token || (cfg.tokenFile && readFileSync(cfg.tokenFile.replace(/^~/, homedir()), "utf8").trim());
  if (!token)
    throw Error("Configure o token: sapucahy config set tokenFile ~/.config/sapucahy/agente.token (ou SAPUCAHY_TOKEN_FILE).");
  const headers = {
    Authorization: "Bearer " + token,
    "X-Client": encodeURIComponent(cfg.client),
    "X-Model": encodeURIComponent(cfg.model),
    "X-Model-Version": encodeURIComponent(cfg.modelVersion),
  };
  if (body)
    Object.assign(headers, {
      "Content-Type": "application/json",
      "Idempotency-Key": v.key || randomUUID(),
    });
  const r = await fetch(url.origin + "/api/v1/" + route, {
    headers,
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  const result = await r.json().catch(() => ({ error: "Resposta inválida" }));
  if (!r.ok) throw Object.assign(Error(r.status + " " + result.error), { code: r.status });
  return result;
}

// ---------- helpers over the authorized record set ----------
let cache;
const records = async () => (cache ??= await api("records"));
async function resolve(key, type) {
  const rows = await records();
  const matches = rows.filter(
    (r) => (!type || r.type === type) && !r.archived && (r.id === key || r.title === key),
  );
  if (matches.length !== 1)
    throw Error((matches.length ? "Nome ambíguo, use o ID: " : "Não encontrado ou sem acesso: ") + key);
  return matches[0];
}
async function scopeId() {
  if (v.project) return (await resolve(v.project, "project")).id;
  if (v.space) return (await resolve(v.space, "space")).id;
}
async function inside(id) {
  const rows = await records();
  const by = new Map(rows.map((r) => [r.id, r]));
  return (r) => {
    if (!id) return true;
    for (let x = r, seen = 0; x && seen < 64; x = by.get(x.parent), seen++)
      if (x.id === id) return true;
    return false;
  };
}
async function today() {
  const session = await api("session");
  return {
    session,
    day: new Date().toLocaleDateString("sv-SE", { timeZone: session.timezone }),
    local: (iso) =>
      new Date(iso).toLocaleString("sv-SE", { timeZone: session.timezone }).slice(0, 16),
  };
}
function readData() {
  const data = v.data ? JSON.parse(v.data === "-" ? readFileSync(0, "utf8") : v.data) : {};
  for (const k of ["status", "next", "due", "owner"]) if (v[k] !== undefined) data[k] = v[k];
  return data;
}
const write = (body) => api(v.direct ? "changes" : "propose", body);

// ---------- commands ----------
const listing = (type) => ({
  usage: `${type}s list [--space ID|--project ID] [--q TEXTO] [--status STATUS]`,
  help: `Lista ${{ space: "Spaces", project: "projetos", collection: "coleções", task: "fichas", record: "registros" }[type]} que o token pode ler, exceto arquivados.`,
  async run() {
    const ok = await inside(await scopeId());
    return (await records()).filter(
      (r) =>
        (type === "record" || r.type === type) &&
        ok(r) &&
        !r.archived &&
        (!v.status || r.status === v.status) &&
        (!v.q || JSON.stringify([r.title, r.next, r.notes, r.owner]).toLowerCase().includes(v.q.toLowerCase())),
    );
  },
});

const commands = {
  whoami: {
    usage: "whoami",
    help: "Mostra o agente autenticado, cliente declarado e direitos por Space.",
    run: () => api("session"),
  },
  config: {
    usage: "config show | config set CHAVE VALOR",
    help: `Lê e grava ${shown}. Chaves: ${KEYS.join(", ")}. Variáveis SAPUCAHY_* têm precedência.`,
    run() {
      if (sub === "set") {
        if (!KEYS.includes(arg)) throw Error("Chave inválida. Use: " + KEYS.join(", "));
        if (arg === "url") new URL(rest[0]);
        mkdirSync(configDir, { recursive: true, mode: 0o700 });
        writeFileSync(configFile, JSON.stringify({ ...readConfig(), [arg]: rest[0] }, null, 2), { mode: 0o600 });
        chmodSync(configFile, 0o600);
        return { saved: arg, file: shown };
      }
      const s = settings();
      return { file: shown, ...s, token: s.token ? "definido (oculto)" : undefined };
    },
  },
  spaces: listing("space"),
  projects: listing("project"),
  collections: listing("collection"),
  tasks: listing("task"),
  records: listing("record"),
  context: {
    usage: "context --project ID",
    help: "Retoma um projeto: fichas abertas, dependências, últimos avanços e eventos.",
    async run() {
      return api("context/" + ((await scopeId()) || (await resolve(sub)).id));
    },
  },
  today: {
    usage: "today",
    help: "Prioridades do dia, entregas atrasadas e de hoje, cobranças e blocos de trabalho.",
    async run() {
      const { day, local } = await today();
      const rows = (await records()).filter((r) => !r.archived);
      const open = rows.filter((r) => r.type === "task" && isOpen(r));
      const titles = new Map(rows.map((r) => [r.id, r.title]));
      return {
        day,
        priorities: open.filter((r) => r.priority === day),
        overdue: open.filter((r) => r.due && r.due < day),
        due: open.filter((r) => r.due === day),
        followUps: open.filter((r) => r.follow && r.follow <= day),
        blocks: rows
          .filter((r) => r.type === "block" && local(r.start).startsWith(day))
          .map((b) => ({ ...b, title: titles.get(b.parent), time: local(b.start).slice(11) + "–" + local(b.end).slice(11) })),
      };
    },
  },
  next: {
    usage: "next [--project ID|--space ID]",
    help: "Fichas abertas com próxima ação definida, por prazo.",
    async run() {
      const ok = await inside(await scopeId());
      return (await records())
        .filter((r) => r.type === "task" && !r.archived && isOpen(r) && r.next?.trim() && ok(r))
        .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || b.updated.localeCompare(a.updated));
    },
  },
  review: {
    usage: "review [--stale DIAS]",
    help: "Revisão semanal: Entrada, projetos sem próxima ação, fichas paradas, cobranças, prazos e bloqueios.",
    run: () => api("review" + (v.stale ? "?stale=" + Number(v.stale) : "")),
  },
  capture: {
    usage: 'capture "TEXTO" [--project ID] [--lang CÓDIGO] [--raw] [--direct] [--key UUID]',
    help:
      'Captura em linguagem natural: "Revisar coleta sexta #Projeto @Ana ! +ligar para Ana". --raw grava o texto literal. ' +
      "--lang (ou a chave lang da configuração) escolhe a língua das datas: " + CAPTURE_LANGS.join(", ") + ".",
    async run() {
      if (!sub) throw Error("Informe o texto da captura.");
      const { day } = await today();
      const places = (await records()).filter((r) => ["space", "project"].includes(r.type) && !r.archived);
      const parsed = v.raw ? { title: sub } : parseCapture(sub, { today: day, projects: places, lang: captureLang() });
      if (parsed.candidates?.length > 1)
        throw Error("Projeto ambíguo: " + parsed.candidates.map((p) => p.title + " (" + p.id + ")").join(", "));
      const parent = parsed.project?.id || (await scopeId());
      if (!parent) throw Error("Indique o projeto com #Nome no texto, --project ou --space.");
      const data = {
        parent,
        title: parsed.title || sub,
        status: "A fazer",
        inbox: true,
        ...(parsed.due && { due: parsed.due }),
        ...(parsed.owner && { owner: parsed.owner }),
        ...(parsed.next && { next: parsed.next }),
        ...(parsed.priority && { priority: day }),
        ...readData(),
      };
      return write({ type: "task", data });
    },
  },
  log: {
    usage: 'log ID "TEXTO" [--key UUID]',
    help: "Registra um avanço (Markdown) numa ficha ou projeto. Exige o direito log ou write; não passa por aprovação.",
    async run() {
      const target = await resolve(sub);
      const text = arg ?? (v.data === "-" ? readFileSync(0, "utf8") : undefined);
      if (!text?.trim()) throw Error("Informe o texto do avanço.");
      return api("log", { parent: target.id, text });
    },
  },
  archive: {
    usage: "archive ID [--direct] [--key UUID]",
    help: "Propõe (ou aplica com --direct) o arquivamento de uma ficha, projeto ou registro: some das listas e do calendário, sem apagar o histórico. Os blocos de horário da ficha vão junto; vínculos de dependência impedem (409). O dono pode desfazer no histórico.",
    async run() {
      const r = await resolve(sub);
      return write({ id: r.id, type: r.type, version: Number(v.recordVersion) || r.version, data: { archived: true } });
    },
  },
  done: {
    usage: "done ID [--direct] [--key UUID]",
    help: "Propõe (ou aplica com --direct) o status Concluído, usando a versão lida.",
    async run() {
      const r = await resolve(sub, "task");
      return write({ id: r.id, type: r.type, version: Number(v.recordVersion) || r.version, data: { status: "Concluído" } });
    },
  },
  create: {
    usage: "create TIPO --project ID --data JSON [--direct] [--key UUID]",
    help: "Cria task, project, collection, link, block ou update. Sem --direct vira proposta.",
    async run() {
      const parent = await scopeId();
      const data = readData();
      if (v.collection) data.collection = (await resolve(v.collection, "collection")).id;
      return write({ type: sub, data: { ...(parent && { parent }), ...data } });
    },
  },
  update: {
    usage: "update ID [--status S] [--next T] [--due D] [--owner P] [--data JSON] [--version N] [--direct]",
    help: "Altera um registro. Sem --direct vira proposta. Use a versão lida para evitar conflitos.",
    async run() {
      const r = await resolve(sub);
      const data = readData();
      if (v.collection) data.collection = (await resolve(v.collection, "collection")).id;
      return write({ id: r.id, type: r.type, version: Number(v.recordVersion) || r.version, data });
    },
  },
  propose: {
    usage: "propose create TIPO ... | propose update ID ...",
    help: "Sempre envia sugestão para aprovação do dono, mesmo com direito write.",
    async run() {
      v.direct = false;
      if (sub === "create") {
        const parent = await scopeId();
        return write({ type: arg, data: { ...(parent && { parent }), ...readData() } });
      }
      if (sub === "update") {
        const r = await resolve(arg);
        return write({ id: r.id, type: r.type, version: Number(v.recordVersion) || r.version, data: readData() });
      }
      throw Error("Use propose create TIPO ou propose update ID.");
    },
  },
  proposals: {
    usage: "proposals list",
    help: "Sugestões deste agente e seus estados (pendente, aprovada, rejeitada).",
    run: () => api("proposals"),
  },
  graph: {
    usage: "graph --item ID",
    help: "Vizinhos de uma ficha no grafo (depende de, gera, substitui).",
    run: () => api("graph/" + encodeURIComponent(v.item || sub)),
  },
  occurrences: {
    usage: "occurrences --from AAAA-MM-DD --to AAAA-MM-DD [--project ID]",
    help: "Ocorrências previstas de recorrências no calendário.",
    async run() {
      if (!v.from || !v.to) throw Error("Informe --from e --to em AAAA-MM-DD");
      const ok = await inside(await scopeId());
      const rows = await records();
      const byId = new Map(rows.map((r) => [r.id, r]));
      return (await api("occurrences?" + new URLSearchParams({ from: v.from, to: v.to }))).filter((p) => ok(byId.get(p.series)));
    },
  },
  history: {
    usage: "history [--since SEQ] [--limit N] [--project ID] [--item ID] [--agent ID] [--client C] [--model M] [--from ISO] [--to ISO]",
    help: "Eventos autorizados. --since devolve só o que veio depois do cursor (seq).",
    async run() {
      const params = new URLSearchParams();
      for (const k of ["client", "agent", "model", "item", "from", "to", "since", "limit"]) if (v[k]) params.set(k, v[k]);
      const project = await scopeId();
      if (project) params.set("project", project);
      return api("history?" + params);
    },
  },
  skill: {
    usage: "skill install --dir PASTA [--force]",
    help: "Baixa a skill da instância (mesma versão do servidor) para PASTA/sapucahy.",
    async run() {
      if (sub !== "install" || !v.dir) throw Error("Use: sapucahy skill install --dir ~/.claude/skills");
      const skill = await api("skill");
      const base = join(v.dir.replace(/^~/, homedir()), skill.name);
      if (existsSync(base) && !v.force) throw Error(base + " já existe. Use --force para substituir.");
      for (const [path, content] of Object.entries(skill.files)) {
        const file = join(base, path);
        if (!file.startsWith(base + "/")) throw Error("Caminho inválido na skill: " + path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, content, { mode: path.endsWith(".sh") ? 0o755 : 0o644 });
      }
      return { installed: base, version: skill.version, files: Object.keys(skill.files).length };
    },
  },
};
commands.help = {
  usage: "help [COMANDO]",
  help: "Mostra a ajuda geral ou de um comando.",
  run: () => helpText(sub),
};

function helpText(name) {
  if (name && commands[name]) {
    const c = commands[name];
    return `sapucahy ${c.usage}\n\n${c.help}\n`;
  }
  const width = Math.max(...Object.keys(commands).map((k) => k.length));
  return [
    `Sapucahy CLI ${VERSION}`,
    "",
    "Uso: sapucahy COMANDO [opções]   ·   sapucahy help COMANDO",
    "",
    ...Object.entries(commands).map(([k, c]) => "  " + k.padEnd(width + 2) + c.help),
    "",
    "Opções gerais: --json (JSON compacto) · --pretty (JSON indentado) · --direct (aplicar em vez de sugerir) · --key UUID (idempotência)",
    `Configuração: ${shown} ou SAPUCAHY_URL, SAPUCAHY_TOKEN_FILE, SAPUCAHY_CLIENT, SAPUCAHY_MODEL, SAPUCAHY_MODEL_VERSION, SAPUCAHY_LANG.`,
    `Status: ${STATUSES.join(", ")}.`,
    "",
  ].join("\n");
}

// ---------- human output ----------
const cell = (s, n) => {
  s = String(s ?? "—").replace(/\s+/g, " ");
  return s.length > n ? s.slice(0, n - 1) + "…" : s.padEnd(n);
};
function table(rows) {
  if (!rows.length) return "  (nada)";
  return rows
    .map((r) =>
      "  " +
      [
        cell(r.id?.slice(0, 8), 8),
        cell(r.title ?? r.text ?? r.action ?? r.change?.data?.title, 46),
        cell(r.status ?? r.state ?? r.type, 13),
        cell(r.owner ?? r.actor?.name ?? r.by?.name ?? "", 14),
        cell(r.due ?? r.time?.slice(0, 16) ?? r.time ?? "", 16),
      ].join("  "),
    )
    .join("\n");
}
function human(result) {
  if (typeof result === "string") return result;
  if (Array.isArray(result)) return table(result);
  if (result && typeof result === "object") {
    const lines = [];
    for (const [k, val] of Object.entries(result)) {
      if (Array.isArray(val)) {
        lines.push(`${k} (${val.length})`, table(val.map((x) => x.task ? { ...x.task, owner: x.affects.length + " afetadas" } : x)));
      } else if (val && typeof val === "object") lines.push(`${k}: ${val.title ?? val.name ?? JSON.stringify(val)}`);
      else if (val !== undefined) lines.push(`${k}: ${val}`);
    }
    return lines.join("\n");
  }
  return String(result);
}

async function main() {
  if (v.version === true && !cmd) return VERSION;
  if (!cmd) return helpText();
  if (v.help) return helpText(cmd);
  const c = commands[cmd];
  if (!c) throw Error("Comando desconhecido: " + cmd + ". Veja sapucahy help.");
  return c.run();
}

main()
  .then((r) => {
    if (typeof r === "string") process.stdout.write(r.endsWith("\n") ? r : r + "\n");
    else if (v.json) console.log(JSON.stringify(r));
    else if (v.pretty) console.log(JSON.stringify(r, null, 2));
    else console.log(human(r));
  })
  .catch((e) => {
    console.error(JSON.stringify({ error: e.message, ...(e.code && { status: e.code }) }));
    process.exitCode = 1;
  });
