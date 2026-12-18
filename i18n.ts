// Interface language. Portuguese is the source: every key is the pt-BR text,
// and messages.mjs holds one row per key with the other languages.
// Stored values (status, block names, relations, field types, event actions)
// stay in Portuguese in the database and are translated only when shown.
import React from "react";
import { CODES, LANGS, formatDate, intlTag, plural, tagOf } from "./locale.mjs";
import { MESSAGES } from "./messages.mjs";

const KEY = "sapucahy-lang";
function saved(): string {
  try {
    const code = localStorage.getItem(KEY);
    return CODES.includes(code) ? code : "pt";
  } catch {
    return "pt";
  }
}

export const lang: string = saved();
export const languages = LANGS;
const column = CODES.indexOf(lang);
const dict = new Map<string, string>();
if (column > 0) for (const row of MESSAGES) if (row[column]) dict.set(row[0], row[column]);
if (typeof document !== "undefined") document.documentElement.lang = tagOf(lang);

type Vars = Record<string, any>;
/** Translates a pt-BR text. {name} placeholders come from vars; "one|other" forms use vars.n. */
export function tr(key: string, vars?: Vars): string {
  let s = dict.get(key) ?? key;
  if (vars && "n" in vars && s.includes("|")) s = plural(lang, vars.n, s);
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}
/** Like tr, but placeholders may be React nodes (e.g. a <strong> inside a sentence). */
export function tj(key: string, vars: Vars) {
  const parts = tr(key).split(/(\{\w+\})/).map((p) => {
    const k = p.slice(1, -1);
    return /^\{\w+\}$/.test(p) && k in vars ? vars[k] : p;
  });
  return React.createElement(React.Fragment, null, ...parts);
}

export function setLang(code: string) {
  try {
    localStorage.setItem(KEY, code);
  } catch {}
  location.reload();
}

/** Date.toLocaleString in the interface language (Latin included). */
export const formatIn = (value: Date | string | number, options: Intl.DateTimeFormatOptions) =>
  formatDate(lang, value, options);
/** Locale for sorting and numbers. */
export const collation = intlTag(lang);
