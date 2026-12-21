// Command palette (⌘K) and global keyboard shortcuts.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { tr } from "./i18n";

export type Command = {
  id: string;
  label: string;
  group: string;
  hint?: string;
  keys?: string;
  icon?: any;
  run: () => void;
};

const fold = (s = "") =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

export function Palette({ commands, close }: { commands: Command[]; close: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const words = fold(query).split(/\s+/).filter(Boolean);
  const results = commands
    .filter((c) => words.every((w) => fold(c.label + " " + (c.hint || "") + " " + c.group).includes(w)))
    .slice(0, 60);
  const current = Math.min(active, Math.max(0, results.length - 1));
  useLayoutEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current, query]);
  const go = (c?: Command) => {
    if (!c) return;
    close();
    c.run();
  };
  let group = "";
  return (
    <div className="palette">
      <div className="paletteInput">
        <Search aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[current] ? "cmd-" + results[current].id : undefined}
          aria-label={tr("Buscar ou executar um comando")}
          placeholder={tr("Buscar fichas, projetos ou ações")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (move) {
              e.preventDefault();
              setActive((current + move + results.length) % Math.max(1, results.length));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(results[current]);
            }
          }}
        />
      </div>
      <ul id="palette-list" role="listbox" ref={list} aria-label={tr("Resultados")}>
        {results.length === 0 && <li className="hint">{tr("Nada encontrado para “{query}”.", { query })}</li>}
        {results.map((c, i) => {
          const heading = c.group !== group;
          group = c.group;
          const I = c.icon;
          return (
            <React.Fragment key={c.id}>
              {heading && (
                <li role="presentation" className="groupLabel">
                  {c.group}
                </li>
              )}
              <li
                id={"cmd-" + c.id}
                role="option"
                aria-selected={i === current}
                onMouseMove={() => i !== current && setActive(i)}
                onClick={() => go(c)}
              >
                {I && <I aria-hidden="true" />}
                <span className="grow">
                  {c.label}
                  {c.hint && <small>{c.hint}</small>}
                </span>
                {c.keys && <kbd>{c.keys}</kbd>}
                {i === current && <CornerDownLeft className="enter" aria-hidden="true" />}
              </li>
            </React.Fragment>
          );
        })}
      </ul>
    </div>
  );
}

export const SHORTCUTS: [string, string][] = [
  ["⌘ K  |  /", "Abrir a paleta de comandos"],
  ["C", "Capturar"],
  ["J  /  K", "Próxima / anterior ficha da lista"],
  ["Enter  |  E", "Abrir a ficha em foco"],
  ["X", "Concluir a ficha em foco"],
  ["1–7", "Mudar o status da ficha em foco"],
  ["P", "Alternar prioridade de hoje"],
  ["G  H", "Ir para Hoje"],
  ["G  E", "Ir para Entrada"],
  ["G  D", "Ir para Próximos dias"],
  ["G  R", "Ir para Revisão semanal"],
  ["G  M", "Ir para Mapa"],
  ["G  S", "Ir para Sugestões"],
  ["?", "Mostrar esta ajuda"],
];

export function ShortcutHelp() {
  return (
    <>
      <h2>{tr("Atalhos de teclado")}</h2>
      <dl className="shortcuts">
        {SHORTCUTS.map(([k, d]) => (
          <div key={k}>
            <dt>
              {k.split(/\s{2,}/).map((part, i) =>
                ["|", "/"].includes(part) ? (
                  <span key={i}> {part === "|" ? tr("ou") : part} </span>
                ) : (
                  <kbd key={i}>{part}</kbd>
                ),
              )}
            </dt>
            <dd>{tr(d)}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">{tr("Os atalhos não disparam enquanto você digita num campo.")}</p>
    </>
  );
}

type Handlers = {
  palette: () => void;
  capture: () => void;
  help: () => void;
  go: (place: string) => void;
  open: (id: string) => void;
  done: (id: string) => void;
  status: (id: string, index: number) => void;
  priority: (id: string) => void;
};
const GOTO = { h: "Hoje", e: "Entrada", d: "Próximos dias", r: "Revisão", m: "Mapa", s: "Sugestões" };

// Rows opt in with data-row="<id>"; J/K move focus between them in DOM order.
export function useShortcuts(enabled: boolean, h: Handlers) {
  const ref = useRef(h);
  ref.current = h;
  useEffect(() => {
    let pending = 0;
    const keys = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        return ref.current.palette();
      }
      if (!enabled || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t.closest("input,textarea,select,[contenteditable],dialog,[popover]")) return;
      const key = e.key.toLowerCase();
      if (Date.now() - pending < 1200 && GOTO[key]) {
        pending = 0;
        e.preventDefault();
        return ref.current.go(GOTO[key]);
      }
      pending = 0;
      const row = t.closest("[data-row]")?.getAttribute("data-row");
      const rows = [...document.querySelectorAll<HTMLElement>("main [data-row]")];
      const focusRow = (i) => {
        const el = rows[Math.max(0, Math.min(rows.length - 1, i))];
        (el?.querySelector<HTMLElement>("[data-focus]") || el)?.focus();
      };
      if (key === "/") {
        e.preventDefault();
        ref.current.palette();
      } else if (e.key === "?") ref.current.help();
      else if (key === "c") {
        e.preventDefault();
        ref.current.capture();
      } else if (key === "g") pending = Date.now();
      else if (key === "j" || key === "k") {
        e.preventDefault();
        const i = rows.findIndex((r) => r.contains(t));
        focusRow(i < 0 ? 0 : i + (key === "j" ? 1 : -1));
      } else if (row && (key === "e" || e.key === "Enter") && !t.matches("button,a")) {
        e.preventDefault();
        ref.current.open(row);
      } else if (row && key === "e") {
        e.preventDefault();
        ref.current.open(row);
      } else if (row && key === "x") ref.current.done(row);
      else if (row && key === "p") ref.current.priority(row);
      else if (row && /^[1-7]$/.test(key)) ref.current.status(row, Number(key) - 1);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [enabled]);
}
