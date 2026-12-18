// Minimal RFC 5545 writer for the read-only calendar feed.
import { isOpen } from "./model.mjs";
import { config } from "./config.mjs";

const escape = (v = "") =>
  String(v)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

// Lines longer than 75 octets are folded with CRLF + space.
function fold(line) {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  const parts = [];
  let chunk = "";
  for (const ch of line) {
    const limit = parts.length ? 74 : 75;
    if (Buffer.byteLength(chunk + ch, "utf8") > limit) {
      parts.push(chunk);
      chunk = "";
    }
    chunk += ch;
  }
  parts.push(chunk);
  return parts.join("\r\n ");
}

const day = (d) => d.replaceAll("-", "");
const utc = (iso) =>
  new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
const nextDay = (d) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};

export function calendar({ name, tasks, blocks, forecasts, titleOf, now }) {
  const stamp = utc(now || new Date().toISOString());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sapucahy//Planner//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:" + escape(name),
    "X-WR-TIMEZONE:" + config.timezone,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];
  const event = (uid, fields) =>
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + uid + "@sapucahy",
      "DTSTAMP:" + stamp,
      ...fields,
      "END:VEVENT",
    );
  for (const t of tasks)
    if (t.due && !t.archived && isOpen(t))
      event(t.id, [
        "DTSTART;VALUE=DATE:" + day(t.due),
        "DTEND;VALUE=DATE:" + day(nextDay(t.due)),
        "SUMMARY:" + escape(t.title),
        "DESCRIPTION:" +
          escape(
            [titleOf(t.parent), t.next && "Próxima ação: " + t.next, t.status]
              .filter(Boolean)
              .join("\n"),
          ),
        "CATEGORIES:Prazo",
        "TRANSP:TRANSPARENT",
      ]);
  for (const b of blocks)
    event(b.id, [
      "DTSTART:" + utc(b.start),
      "DTEND:" + utc(b.end),
      "SUMMARY:" + escape(titleOf(b.parent)),
      "CATEGORIES:Bloco de trabalho",
    ]);
  for (const f of forecasts)
    event(f.series + "-" + f.due, [
      "DTSTART;VALUE=DATE:" + day(f.due),
      "DTEND;VALUE=DATE:" + day(nextDay(f.due)),
      "SUMMARY:" + escape(f.title + " (prevista)"),
      "CATEGORIES:Prevista",
      "TRANSP:TRANSPARENT",
    ]);
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
