import { config } from "./config.mjs";
// Dates are civil dates in the planner time zone (PLANNER_TZ).
// UTC arithmetic avoids local clock shifts.
export const localDay = (when = new Date()) =>
  when.toLocaleDateString("sv-SE", { timeZone: config.timezone });
export function shift(day, days) {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate() + days);
  return d.getUTCFullYear() > 9999 ? null : d.toISOString().slice(0, 10);
}
function at(source, n) {
  const { frequency, interval, anchor } = source.repeat;
  const count = n * interval;
  if (frequency === "daily" || frequency === "weekly")
    return shift(source.due, count * (frequency === "weekly" ? 7 : 1));
  const d = new Date(source.due);
  const day = anchor || d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + count * (frequency === "yearly" ? 12 : 1));
  if (d.getUTCFullYear() > 9999) return null;
  const last = new Date(d);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(last.getUTCDate(), day));
  return d.toISOString().slice(0, 10);
}
export function dates(source, from, to) {
  const { due, repeat } = source;
  if (!due || !repeat || source.archived || due >= to) return [];
  const end = repeat.until && repeat.until < to ? repeat.until : to;
  const months =
    (Number(from.slice(0, 4)) - Number(due.slice(0, 4))) * 12 +
    Number(from.slice(5, 7)) -
    Number(due.slice(5, 7));
  const days = (Date.parse(from) - Date.parse(due)) / 86400000;
  const units = {
    daily: days,
    weekly: days / 7,
    monthly: months,
    yearly: months / 12,
  };
  const out = [];
  for (
    let i = Math.max(1, Math.floor(units[repeat.frequency] / repeat.interval));
    ;
    i++
  ) {
    const date = at(source, i);
    if (!date || date > end) break;
    if (date >= from) out.push(date);
  }
  return out;
}
export function nextDue(source) {
  const date = at(source, 1);
  return source.repeat.until && date > source.repeat.until ? null : date;
}
