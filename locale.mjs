// Interface languages, date formatting and plural rules. Dependency-free:
// shared by the web app, the capture parser and the demo seed.
// Intl has no Latin calendar data (it falls back to English), so Latin
// month and weekday names are filled in by hand over en-GB parts.

export const LANGS = [
  { code: "pt", tag: "pt-BR", name: "Português" },
  { code: "en", tag: "en-US", name: "English" },
  { code: "es", tag: "es-ES", name: "Español" },
  { code: "fr", tag: "fr-FR", name: "Français" },
  { code: "it", tag: "it-IT", name: "Italiano" },
  { code: "la", tag: "la", name: "Latina" },
  { code: "ru", tag: "ru-RU", name: "Русский" },
  { code: "zh", tag: "zh-Hans", name: "中文" },
];
export const CODES = LANGS.map((l) => l.code);
export const tagOf = (code) => LANGS.find((l) => l.code === code)?.tag || "pt-BR";
// Locale handed to Intl (collation, numbers, dates); Latin borrows en-GB order.
export const intlTag = (code) => (code === "la" ? "en-GB" : tagOf(code));

const EN_MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const EN_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const LA_MONTHS = ["Ianuarii", "Februarii", "Martii", "Aprilis", "Maii", "Iunii", "Iulii", "Augusti", "Septembris", "Octobris", "Novembris", "Decembris"];
const LA_MONTHS_SHORT = ["Ian.", "Feb.", "Mart.", "Apr.", "Mai.", "Iun.", "Iul.", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const LA_DAYS = ["dies Solis", "dies Lunae", "dies Martis", "dies Mercurii", "dies Iovis", "dies Veneris", "dies Saturni"];
const LA_DAYS_SHORT = ["Sol.", "Lun.", "Mart.", "Merc.", "Iov.", "Ven.", "Sat."];

const find = (list, value) => {
  const v = value.toLowerCase().replace(/\.$/, "");
  return list.findIndex((name) => name === v || (v.length >= 3 && name.startsWith(v)));
};

/** Formats a date like Date.toLocaleString(locale, options), Latin included. */
export function formatDate(code, value, options = {}) {
  const d = value instanceof Date ? value : new Date(value);
  if (code !== "la") return d.toLocaleString(tagOf(code), options);
  const parts = new Intl.DateTimeFormat("en-GB", options).formatToParts(d);
  return parts
    .map((p, i) => {
      if (p.type === "month" && !/^\d+$/.test(p.value)) {
        const m = find(EN_MONTHS, p.value);
        return m < 0 ? p.value : (p.value.length > 4 ? LA_MONTHS : LA_MONTHS_SHORT)[m];
      }
      if (p.type === "weekday") {
        const w = find(EN_DAYS, p.value);
        return w < 0 ? p.value : (p.value.length > 4 ? LA_DAYS : LA_DAYS_SHORT)[w];
      }
      if (p.type === "literal" && parts[i - 1]?.type === "weekday" && p.value === " ") return ", ";
      return p.value;
    })
    .join("");
}

/**
 * Picks a plural form. `forms` is "one|other" ("one|few|many" in Russian,
 * a single form in Chinese); each form may use {n}.
 */
export function plural(code, n, forms) {
  const list = forms.split("|");
  if (list.length === 1) return list[0];
  // CLDR puts 0 in "one" for pt; Brazilian usage says "0 fichas".
  const cat = code === "pt" ? (n === 1 ? "one" : "other") : new Intl.PluralRules(code === "la" ? "en" : tagOf(code)).select(n);
  if (list.length >= 3) return list[cat === "one" ? 0 : cat === "few" ? 1 : 2];
  return list[cat === "one" ? 0 : list.length - 1];
}
