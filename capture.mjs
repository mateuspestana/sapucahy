// Natural-language capture in Brazilian Portuguese, without any model call.
// "Revisar coleta sexta #Orion @Ana ! +ligar para a equipe" becomes
// { title: "Revisar coleta", due, project, owner: "Ana", priority, next }.
// Shared by the web app and the CLI, so it must stay dependency-free.

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const at = (d) => Date.parse(d + "T00:00:00Z");
const add = (d, n) => iso(at(d) + n * DAY);
const weekday = (d) => new Date(at(d)).getUTCDay();
const valid = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? iso(t) : null;
};

// Same-length fold: each character maps to exactly one character, so match
// positions in the folded text are valid in the original text.
export function foldKeepLength(text) {
  return Array.from(text, (ch) => {
    const f = ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return f.length === ch.length ? f : ch;
  }).join("");
}
const fold = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

const WEEKDAYS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const LEAD = "(?:(?:ate|para|pra|no|na|em|de|da|do) (?:o |a )?)?";

// Each rule returns a date (AAAA-MM-DD) from the regex match and today.
const RULES = [
  [/\bdepois de amanha\b/, (m, t) => add(t, 2)],
  [new RegExp("\\b" + LEAD + "(hoje|amanha)\\b"), (m, t) => (m[1] === "hoje" ? t : add(t, 1))],
  [
    new RegExp(
      "\\b" + LEAD + "(?:(?:proxim[oa]|nest[ea]) )?(" + WEEKDAYS.join("|") + ")(?:-feira)?\\b",
    ),
    (m, t) => {
      const diff = (WEEKDAYS.indexOf(m[1]) - weekday(t) + 7) % 7;
      return add(t, diff || 7);
    },
  ],
  [/\b(?:(?:na )?proxima semana|semana que vem)\b/, (m, t) => add(t, ((8 - weekday(t)) % 7) || 7)],
  [/\b(?:em|daqui a) (\d{1,3}) (dias?|semanas?|mes|meses)\b/, (m, t) => {
    const n = Number(m[1]);
    if (m[2].startsWith("dia")) return add(t, n);
    if (m[2].startsWith("semana")) return add(t, 7 * n);
    const [y, mo, d] = t.split("-").map(Number);
    const total = mo - 1 + n;
    const year = y + Math.floor(total / 12),
      month = (total % 12) + 1;
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return valid(year, month, Math.min(d, last));
  }],
  [new RegExp("\\b" + LEAD + "fim do mes\\b"), (m, t) => {
    const [y, mo] = t.split("-").map(Number);
    return iso(Date.UTC(y, mo, 0));
  }],
  [/\b(\d{4})-(\d{2})-(\d{2})\b/, (m) => valid(+m[1], +m[2], +m[3])],
  [new RegExp("\\b" + LEAD + "(\\d{1,2})/(\\d{1,2})(?:/(\\d{2}|\\d{4}))?\\b"), (m, t) => {
    const d = +m[1],
      mo = +m[2];
    if (m[3]) return valid(m[3].length === 2 ? 2000 + +m[3] : +m[3], mo, d);
    const y = +t.slice(0, 4);
    const date = valid(y, mo, d);
    return date && date < t ? valid(y + 1, mo, d) : date;
  }],
  [new RegExp("\\b" + LEAD + "dia (\\d{1,2})\\b"), (m, t) => {
    const d = +m[1];
    let [y, mo] = t.split("-").map(Number);
    for (let i = 0; i < 13; i++) {
      const date = valid(y, mo, d);
      if (date && date >= t) return date;
      mo = mo === 12 ? 1 : mo + 1;
      if (mo === 1) y++;
    }
    return null;
  }],
];

function findDate(folded, today) {
  let best = null;
  for (const [re, fn] of RULES) {
    const m = re.exec(folded);
    if (!m) continue;
    const value = fn(m, today);
    if (value && (!best || m.index < best.index))
      best = { index: m.index, length: m[0].length, value };
  }
  return best;
}

export function matchProject(query, projects = []) {
  const q = fold(query.replace(/_/g, " "));
  const by = (test) => projects.filter((p) => test(fold(p.title)));
  for (const list of [by((t) => t === q), by((t) => t.startsWith(q)), by((t) => t.includes(q))])
    if (list.length) return list;
  return [];
}

/**
 * @param {string} text
 * @param {{today: string, projects?: {id:string,title:string}[], ignore?: string[]}} options
 *   ignore: kinds ("due", "project", "owner", "priority", "next") to keep as literal text.
 */
export function parseCapture(text, { today, projects = [], ignore = [] } = {}) {
  if (!today) throw Error("parseCapture precisa de today");
  const skip = new Set(ignore);
  const cut = []; // [start, end) ranges removed from the title
  const tokens = [];
  const result = { title: "", due: undefined, project: undefined, candidates: [], owner: undefined, priority: false, next: undefined, tokens };

  let source = String(text).replace(/\s+/g, " ").trim();

  // "+texto" until the end is the next action.
  const next = /(?:^|\s)\+(\S.*)$/.exec(source);
  if (next && !skip.has("next")) {
    result.next = next[1].trim();
    tokens.push({ kind: "next", text: next[0].trim(), value: result.next });
    source = source.slice(0, next.index);
  }

  const take = (kind, start, end, value) => {
    cut.push([start, end]);
    tokens.push({ kind, text: source.slice(start, end).trim(), value });
  };

  if (!skip.has("project")) {
    const m = /(?:^|\s)#(?:"([^"]+)"|([^\s#@!]+))/u.exec(source);
    if (m) {
      const query = m[1] ?? m[2];
      const found = matchProject(query, projects);
      result.candidates = found;
      if (found.length === 1) result.project = found[0];
      take("project", m.index, m.index + m[0].length, result.project?.id ?? query);
    }
  }
  if (!skip.has("owner")) {
    const m = /(?:^|\s)@(?:"([^"]+)"|([^\s#@!]+))/u.exec(source);
    if (m) {
      result.owner = (m[1] ?? m[2]).replace(/_/g, " ");
      take("owner", m.index, m.index + m[0].length, result.owner);
    }
  }
  if (!skip.has("priority")) {
    const m = /(?:^|\s)!(?=\s|$)/.exec(source);
    if (m) {
      result.priority = true;
      take("priority", m.index, m.index + m[0].length, today);
    }
  }
  if (!skip.has("due")) {
    // Hide already-consumed ranges so dates are not read inside #tags.
    let masked = foldKeepLength(source);
    for (const [a, b] of cut) masked = masked.slice(0, a) + " ".repeat(b - a) + masked.slice(b);
    const found = findDate(masked, today);
    if (found) {
      result.due = found.value;
      take("due", found.index, found.index + found.length, found.value);
    }
  }

  let title = "";
  let pos = 0;
  for (const [a, b] of cut.sort((x, y) => x[0] - y[0])) {
    title += source.slice(pos, Math.max(pos, a)) + " ";
    pos = Math.max(pos, b);
  }
  title += source.slice(pos);
  result.title = title.replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, "").trim();
  return result;
}

// Human label for a parsed due date, e.g. "sex., 18 dez." in pt-BR.
export function describeDay(day, today) {
  if (day === today) return "hoje";
  if (day === add(today, 1)) return "amanhã";
  const [y, m, d] = day.split("-");
  const label = new Date(at(day)).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return y === today.slice(0, 4) ? label : label + " " + y;
}

