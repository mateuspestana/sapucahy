// RFC 4180 CSV parsing and value coercion for the import wizard.
// Accepts comma or semicolon (detected from the header line) and a BOM.
export function parseCsv(text) {
  text = String(text).replace(/^﻿/, "");
  const head = text.slice(0, text.search(/\r?\n|$/));
  const sep =
    (head.match(/;/g) || []).length > (head.match(/,/g) || []).length
      ? ";"
      : head.includes("\t") && !head.includes(",")
        ? "\t"
        : ",";
  const rows = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const clean = rows.filter((r) => r.some((c) => c.trim() !== ""));
  const [header = [], ...body] = clean;
  return { header: header.map((h) => h.trim()), rows: body };
}

const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();

// Guess which planner field a CSV column feeds, from common export headers.
const GUESS = {
  title: ["titulo", "title", "name", "nome", "tarefa", "task", "card name", "content", "ficha"],
  status: ["status", "estado", "situacao", "list", "lista", "list name", "section"],
  owner: ["responsavel", "owner", "assignee", "assigned to", "members", "pessoa", "dono"],
  due: ["prazo", "due", "due date", "data de entrega", "deadline", "vencimento", "date", "data"],
  follow: ["cobrar em", "follow up", "follow-up", "lembrete"],
  next: ["proxima acao", "next action", "next step", "proximo passo"],
  notes: ["notas", "notes", "description", "descricao", "card description", "comentarios"],
};
export function guessField(header, fields = []) {
  const h = fold(header);
  for (const [key, names] of Object.entries(GUESS))
    if (names.includes(h)) return key;
  const extra = fields.find((f) => fold(f.name) === h);
  return extra ? "extra." + extra.name : "";
}

const STATUS = {
  "A fazer": ["a fazer", "to do", "todo", "not started", "nao iniciado", "backlog", "novo", "open", "aberto"],
  "Em andamento": ["em andamento", "in progress", "doing", "fazendo", "andamento", "started"],
  Aguardando: ["aguardando", "waiting", "on hold", "pausado", "pendente"],
  Bloqueado: ["bloqueado", "blocked", "impedido"],
  "Em revisão": ["em revisao", "review", "in review", "revisao", "qa"],
  Concluído: ["concluido", "done", "complete", "completed", "feito", "finalizado", "closed", "fechado", "true", "sim", "yes", "x"],
  Cancelado: ["cancelado", "canceled", "cancelled", "descartado", "wont do"],
};
export function guessStatus(value) {
  const v = fold(value);
  for (const [status, names] of Object.entries(STATUS))
    if (names.includes(v)) return status;
  return "";
}

const MONTHS = {
  jan: 1, january: 1, janeiro: 1, feb: 2, fev: 2, february: 2, fevereiro: 2,
  mar: 3, march: 3, marco: 3, apr: 4, abr: 4, april: 4, abril: 4,
  may: 5, mai: 5, maio: 5, jun: 6, june: 6, junho: 6, jul: 7, july: 7, julho: 7,
  aug: 8, ago: 8, august: 8, agosto: 8, sep: 9, set: 9, sept: 9, september: 9, setembro: 9,
  oct: 10, out: 10, october: 10, outubro: 10, nov: 11, november: 11, novembro: 11,
  dec: 12, dez: 12, december: 12, dezembro: 12,
};
const ymd = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d
    ? t.toISOString().slice(0, 10)
    : "";
};
// Dates: 2027-01-04, 04/01/2027 (dia/mês), "January 4, 2027", "4 de janeiro de 2027".
export function toDate(value) {
  const v = fold(value).replace(/\s+\d{1,2}:\d{2}.*$/, "");
  if (!v) return "";
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(v);
  if (m) return ymd(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  m = /^([a-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(v);
  if (m && MONTHS[m[1]]) return ymd(+m[3], MONTHS[m[1]], +m[2]);
  m = /^(\d{1,2})(?: de)? ([a-z]+)\.?(?: de)? (\d{4})$/.exec(v);
  if (m && MONTHS[m[2]]) return ymd(+m[3], MONTHS[m[2]], +m[1]);
  return "";
}

// Converts a cell into the type of a custom field; undefined means "skip".
export function toFieldValue(field, value) {
  const v = String(value ?? "").trim();
  if (!v) return undefined;
  switch (field.type) {
    case "número": {
      const n = Number(v.replace(/\s/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
      return Number.isFinite(n) ? n : undefined;
    }
    case "checkbox":
      return ["sim", "yes", "true", "x", "1", "checked", "verdadeiro"].includes(fold(v));
    case "data":
      return toDate(v) || undefined;
    case "seleção":
      return field.options?.find((o) => fold(o) === fold(v));
    case "URL":
      return /^https?:\/\//i.test(v) ? v : undefined;
    default:
      return v.slice(0, 12000);
  }
}
