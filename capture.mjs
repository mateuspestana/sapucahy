// Natural-language capture without any model call, in every interface
// language. "Revisar coleta sexta #Orion @Ana ! +ligar para a equipe" becomes
// { title: "Revisar coleta", due, project, owner: "Ana", priority, next }.
// Shared by the web app and the CLI, so it must stay dependency-free.
import { formatDate } from "./locale.mjs";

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

// Date words per language, already folded (lower case, no diacritics), since
// they are matched against folded text. Every pattern only uses (?:) groups,
// except where a capture is documented.
// inN: group 1 = amount, group 2 = unit; units.d / units.w classify the unit
// (anything else counts as months). dayN: group 1 = day of the month.
const LEX = {
  pt: {
    today: "hoje", tomorrow: "amanha", after: "depois de amanha",
    lead: "(?:(?:ate|para|pra|no|na|em|de|da|do) (?:o |a )?)?",
    weekdays: ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"],
    wdPre: "(?:(?:proxim[oa]|nest[ea]) )?", wdPost: "(?:-feira)?",
    nextWeek: "(?:na )?proxima semana|semana que vem",
    inN: "(?:em|daqui a) (\\d{1,3}) (dias?|semanas?|mes|meses)", units: { d: "^dia", w: "^semana" },
    endMonth: "fim do mes", dayN: "dia (\\d{1,2})",
    words: ["hoje", "amanhã"],
  },
  en: {
    today: "today", tomorrow: "tomorrow", after: "(?:the )?day after tomorrow",
    lead: "(?:(?:by|on|until|due|for) )?",
    weekdays: ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
    wdPre: "(?:(?:next|this) )?", wdPost: "",
    nextWeek: "next week",
    inN: "in (\\d{1,3}) (days?|weeks?|months?)", units: { d: "^day", w: "^week" },
    endMonth: "(?:the )?end of (?:the )?month", dayN: "the (\\d{1,2})(?:st|nd|rd|th)",
    monthFirst: true,
    words: ["today", "tomorrow"],
  },
  es: {
    today: "hoy", tomorrow: "manana", after: "pasado manana",
    lead: "(?:(?:para|antes del?|hasta el|el) )?",
    weekdays: ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"],
    wdPre: "(?:(?:proximo|este) )?", wdPost: "(?: que viene)?",
    nextWeek: "(?:la )?(?:proxima semana|semana que viene)",
    inN: "(?:en|dentro de) (\\d{1,3}) (dias?|semanas?|mes|meses)", units: { d: "^dia", w: "^semana" },
    endMonth: "(?:a )?fin(?:al)? de(?:l)? mes", dayN: "(?:el )?dia (\\d{1,2})",
    words: ["hoy", "mañana"],
  },
  fr: {
    today: "aujourd['’]hui", tomorrow: "demain", after: "apres-demain",
    lead: "(?:(?:pour|avant|le|ce) )?",
    weekdays: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
    wdPre: "", wdPost: "(?: prochain)?",
    nextWeek: "(?:la )?semaine prochaine",
    inN: "dans (\\d{1,3}) (jours?|semaines?|mois)", units: { d: "^jour", w: "^semaine" },
    endMonth: "(?:a la |en )?fin du mois", dayN: "le (\\d{1,2})",
    words: ["aujourd’hui", "demain"],
  },
  it: {
    today: "oggi", tomorrow: "domani", after: "dopodomani",
    lead: "(?:(?:entro|per|di) (?:il |la )?)?",
    weekdays: ["domenica", "lunedi", "martedi", "mercoledi", "giovedi", "venerdi", "sabato"],
    wdPre: "(?:(?:prossim[oa]|quest[oa]) )?", wdPost: "(?: prossim[oa])?",
    nextWeek: "(?:la )?(?:prossima settimana|settimana prossima)",
    inN: "(?:tra|fra) (\\d{1,3}) (giorn[oi]|settiman[ae]|mes[ei])", units: { d: "^giorn", w: "^settiman" },
    endMonth: "fine (?:del )?mese", dayN: "il (\\d{1,2})",
    words: ["oggi", "domani"],
  },
  la: {
    today: "hodie", tomorrow: "cras", after: "perendie",
    lead: "(?:(?:ante|ad|usque ad) )?",
    weekdays: ["(?:die )?(?:solis|dominic[ao])", "(?:die )?lunae", "(?:die )?martis", "(?:die )?mercurii", "(?:die )?iovis", "(?:die )?veneris", "(?:die )?saturni"],
    wdPre: "", wdPost: "",
    nextWeek: "proxima hebdomade|hebdomade proxima",
    inN: "(?:post|intra) (\\d{1,3}) (dies|diem|hebdomad\\p{L}*|mens\\p{L}*)", units: { d: "^die", w: "^hebdomad" },
    endMonth: "(?:ad )?(?:finem mensis|exeunte mense)", dayN: "die (\\d{1,2})",
    words: ["hodie", "cras"],
  },
  ru: {
    today: "сегодня", tomorrow: "завтра", after: "послезавтра",
    lead: "(?:(?:в|во|до|к|на) )?",
    weekdays: ["воскресенье", "понедельник", "вторник", "сред[аеу]", "четверг", "пятниц[аеу]", "суббот[аеу]"],
    wdPre: "(?:(?:следующ\\p{L}*|эт\\p{L}*) )?", wdPost: "",
    nextWeek: "(?:на )?следующе\\p{L}* недел\\p{L}*",
    inN: "через (\\d{1,3}) (дн\\p{L}*|день|недел\\p{L}*|месяц\\p{L}*)", units: { d: "^(?:дн|день)", w: "^недел" },
    endMonth: "(?:в |к )?конц[еу] месяца", dayN: "(\\d{1,2})(?:-?го)? числа",
    words: ["сегодня", "завтра"],
  },
  zh: {
    today: "今天", tomorrow: "明天", after: "后天",
    lead: "(?:在|到|于)?",
    weekdays: ["(?:周|星期|礼拜)[日天]", "(?:周|星期|礼拜)一", "(?:周|星期|礼拜)二", "(?:周|星期|礼拜)三", "(?:周|星期|礼拜)四", "(?:周|星期|礼拜)五", "(?:周|星期|礼拜)六"],
    wdPre: "(?:下个?|这个?|本)?", wdPost: "",
    nextWeek: "下个?(?:周|星期|礼拜)",
    inN: "(\\d{1,3}) ?个?(天|周|星期|月)(?:以?后|之后)", units: { d: "^天", w: "^(?:周|星期)" },
    endMonth: "月底", dayN: "(\\d{1,2})[号日]",
    monthDay: "(\\d{1,2})月(\\d{1,2})[日号]?",
    monthFirst: true, unbounded: true,
    words: ["今天", "明天"],
  },
};
export const CAPTURE_LANGS = Object.keys(LEX);

function nearestDay(t, d) {
  let [y, mo] = t.split("-").map(Number);
  for (let i = 0; i < 13; i++) {
    const date = valid(y, mo, d);
    if (date && date >= t) return date;
    mo = mo === 12 ? 1 : mo + 1;
    if (mo === 1) y++;
  }
  return null;
}
const dayMonth = (t, d, mo, year) => {
  if (year) return valid(year.length === 2 ? 2000 + +year : +year, mo, d);
  const y = +t.slice(0, 4);
  const date = valid(y, mo, d);
  return date && date < t ? valid(y + 1, mo, d) : date;
};

const cache = new Map();
// Each rule returns a date (AAAA-MM-DD) from the regex match and today.
function rulesFor(code) {
  if (cache.has(code)) return cache.get(code);
  const L = LEX[code] || LEX.pt;
  const B = L.unbounded ? "" : "(?<![\\p{L}\\p{N}])",
    E = L.unbounded ? "" : "(?![\\p{L}\\p{N}])";
  const re = (body) => new RegExp(B + body + E, "u");
  const days = L.weekdays.map((w) => new RegExp("^(?:" + w + ")$", "u"));
  const rules = [
    [re("(?:" + L.after + ")"), (m, t) => add(t, 2)],
    [re(L.lead + "(?:(" + L.today + ")|(?:" + L.tomorrow + "))"), (m, t) => (m[1] ? t : add(t, 1))],
    [
      re(L.lead + L.wdPre + "(" + L.weekdays.join("|") + ")" + L.wdPost),
      (m, t) => {
        const diff = (days.findIndex((d) => d.test(m[1])) - weekday(t) + 7) % 7;
        return add(t, diff || 7);
      },
    ],
    [re("(?:" + L.nextWeek + ")"), (m, t) => add(t, ((8 - weekday(t)) % 7) || 7)],
    [re(L.inN), (m, t) => {
      const n = Number(m[1]);
      if (new RegExp(L.units.d, "u").test(m[2])) return add(t, n);
      if (new RegExp(L.units.w, "u").test(m[2])) return add(t, 7 * n);
      const [y, mo, d] = t.split("-").map(Number);
      const total = mo - 1 + n;
      const year = y + Math.floor(total / 12),
        month = (total % 12) + 1;
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      return valid(year, month, Math.min(d, last));
    }],
    [re(L.lead + "(?:" + L.endMonth + ")"), (m, t) => {
      const [y, mo] = t.split("-").map(Number);
      return iso(Date.UTC(y, mo, 0));
    }],
    [/\b(\d{4})-(\d{2})-(\d{2})\b/, (m) => valid(+m[1], +m[2], +m[3])],
    [re(L.lead + "(\\d{1,2})/(\\d{1,2})(?:/(\\d{2}|\\d{4}))?"), (m, t) =>
      L.monthFirst ? dayMonth(t, +m[2], +m[1], m[3]) : dayMonth(t, +m[1], +m[2], m[3])],
    ...(L.monthDay ? [[re(L.lead + L.monthDay), (m, t) => dayMonth(t, +m[2], +m[1])]] : []),
    [re(L.lead + "(?:" + L.dayN + ")"), (m, t) => nearestDay(t, +m[1])],
  ];
  cache.set(code, rules);
  return rules;
}

function findDate(folded, today, lang) {
  let best = null;
  for (const [re, fn] of rulesFor(lang)) {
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
 * @param {{today: string, projects?: {id:string,title:string}[], ignore?: string[], lang?: string}} options
 *   ignore: kinds ("due", "project", "owner", "priority", "next") to keep as literal text.
 *   lang: interface language whose date words are recognised (default "pt").
 */
export function parseCapture(text, { today, projects = [], ignore = [], lang = "pt" } = {}) {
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
    const found = findDate(masked, today, lang);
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
export function describeDay(day, today, lang = "pt") {
  const words = (LEX[lang] || LEX.pt).words;
  if (day === today) return words[0];
  if (day === add(today, 1)) return words[1];
  const [y] = day.split("-");
  const label = formatDate(lang, new Date(at(day)), {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return y === today.slice(0, 4) ? label : label + " " + y;
}

