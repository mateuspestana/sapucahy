// Shared client helpers: API access, dates in the planner time zone, status
// vocabulary and the small primitives every screen uses.
import React, { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { QueryClient, useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import statusList from "./statuses.json";
import { tr, formatIn } from "./i18n";

export type Row = { id: string; type: string; [k: string]: any };
export const status: string[] = statusList;
export const isOpen = (r) => !["Concluído", "Cancelado"].includes(r.status);
// Próximos passos: prazo mais próximo primeiro (sem prazo no fim), depois a
// ficha mexida por último; o mesmo critério de `sapucahy next`.
export const byDue = (a, b) =>
  (a.due || "9999").localeCompare(b.due || "9999") ||
  String(b.updated || "").localeCompare(String(a.updated || ""));
// One hue per status, tuned to read on both themes (see --st-* in style.css).
export const statusKey = (s) =>
  ({
    "A fazer": "todo",
    "Em andamento": "doing",
    Aguardando: "waiting",
    Bloqueado: "blocked",
    "Em revisão": "review",
    Concluído: "done",
    Cancelado: "cancelled",
  })[s] || "other";

// Runtime facts that come from /session.
export const runtime = { tz: "America/Sao_Paulo", owner: "Proprietário" };

export const qc = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: true } },
});
export async function request(route, data?: any) {
  const res = await fetch(
    "/api/v1/" + route,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const body = await res.json();
  if (!res.ok) {
    if (res.status === 401) qc.invalidateQueries({ queryKey: ["session"] });
    throw Error(tr(String(body.error ?? "")));
  }
  return body;
}
export function useData(path, enabled = true) {
  return useQuery({
    queryKey: [path],
    queryFn: () => request(path),
    enabled,
    refetchInterval: path === "session" ? false : 15000,
  });
}

export const when = (
  dt,
  format: any = { dateStyle: "short", timeStyle: "short" },
) => formatIn(new Date(dt), { timeZone: runtime.tz, ...format });
export const local = (d = new Date()) =>
  d
    .toLocaleString("sv-SE", { timeZone: runtime.tz })
    .slice(0, 16)
    .replace(" ", "T");
export const today = () => local().slice(0, 10);
export const plus = (d, n) =>
  new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10);
export const date = (d, format: any = { day: "2-digit", month: "short" }) =>
  d ? when(d + "T12:00Z", format) : "—";
// Converts a datetime-local value in the planner zone to UTC ISO.
export function zoned(value: string) {
  const guess = new Date(value + ":00Z");
  const shown = new Date(guess.toLocaleString("en-US", { timeZone: runtime.tz }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() + (utc.getTime() - shown.getTime())).toISOString();
}

export const options = (items: any[]) =>
  items.map((i) => (
    <option key={i.id ?? i} value={i.id ?? i}>
      {i.title ?? i}
    </option>
  ));

export function Button({ icon: I, label, onClick, ...props }: any) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      {...props}
    >
      <I aria-hidden="true" />
    </button>
  );
}

export function Dialog({ children, close, side = false, wide = false }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={[side && "side", wide && "wide"].filter(Boolean).join(" ")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <Button icon={X} label={tr("Fechar")} className="close" onClick={close} />
        {children}
      </section>
    </dialog>
  );
}

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Cross-fades a navigation through the View Transitions API when available.
export function transition(update: () => void) {
  const doc: any = document;
  if (!doc.startViewTransition || still()) return update();
  doc.startViewTransition(() => flushSync(update));
}

// Theme: "auto" follows the system; the choice is kept on this device.
export type Theme = "auto" | "light" | "dark";
export function applyTheme(theme: Theme) {
  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("sapucahy-theme", theme);
  } catch {}
}
export const savedTheme = (): Theme => {
  try {
    return (localStorage.getItem("sapucahy-theme") as Theme) || "auto";
  } catch {
    return "auto";
  }
};

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "?";

export function Empty({ title, children }: any) {
  return (
    <div className="empty">
      <img src="/star.svg" alt="" width="28" height="28" />
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
