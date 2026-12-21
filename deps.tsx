// Dependências sem xyflow: os helpers do grafo (direção das setas, cadeias
// antes/depois) e a seção da ficha. Fica fora de graph.tsx para não puxar o
// chunk do mapa para o bundle principal.
import React, { useId, useMemo, useState } from "react";
import { Network, X } from "lucide-react";
import { statusKey, date, isOpen, byDue } from "./lib";
import { tr } from "./i18n";

// As setas vão sempre do que vem antes para o que vem depois.
export const flow = (l) =>
  l.relation === "gera"
    ? { from: l.parent, to: l.target, label: tr("gera") }
    : l.relation === "substitui"
      ? { from: l.target, to: l.parent, label: tr("substituída por") }
      : { from: l.target, to: l.parent, label: tr("libera") };

// Ligações vivas: as duas pontas existem e nenhuma foi arquivada.
export const liveLinks = (ctx) =>
  ctx.of("link").filter((l) => {
    const a = ctx.by(l.parent),
      b = ctx.by(l.target);
    return a && b && !a.archived && !b.archived;
  });

// Tudo o que vem antes ("up") ou depois ("down") de start, por qualquer relação.
export function reach(links, start: string, dir: "up" | "down") {
  const next = new Map<string, string[]>();
  for (const l of links) {
    const f = flow(l);
    const [a, b] = dir === "down" ? [f.from, f.to] : [f.to, f.from];
    if (!next.has(a)) next.set(a, []);
    next.get(a).push(b);
  }
  const seen = new Set<string>(),
    queue = [start];
  while (queue.length)
    for (const y of next.get(queue.shift()) || [])
      if (y !== start && !seen.has(y)) {
        seen.add(y);
        queue.push(y);
      }
  return seen;
}

// O projeto mais próximo de uma ficha (ou o Space, se ela estiver solta nele).
export function placeOf(r, by) {
  for (let p = by(r?.parent); p; p = by(p.parent)) if (p.type !== "collection") return p;
}

const fold = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function Chip({ ctx, r, link, label = "" }) {
  const where = placeOf(r, ctx.by);
  return (
    <span className={"depChip st-" + statusKey(r.status) + (isOpen(r) ? "" : " done")}>
      <button type="button" onClick={() => ctx.edit(r)}>
        <i className={"dot st-" + statusKey(r.status)} aria-hidden="true" />
        <span>
          {label && <em>{label} </em>}
          {r.title}
          <small>
            {[where?.title, r.due && date(r.due), !isOpen(r) && tr(r.status)].filter(Boolean).join(" · ")}
          </small>
        </span>
      </button>
      <button
        type="button"
        className="unlink"
        aria-label={tr("Remover ligação com “{title}”", { title: r.title })}
        title={tr("Remover ligação com “{title}”", { title: r.title })}
        onClick={() => ctx.save(link, { archived: true }, () => {})}
      >
        <X aria-hidden="true" />
      </button>
    </span>
  );
}

// Seção da ficha: o que ela espera, o que ela libera e um campo para ligar
// outra ficha pelo nome, sem sair da gaveta.
export function Dependencies({ ctx, id, onMap }) {
  const { of, by, save, busy } = ctx;
  const listId = useId();
  const me = by(id);
  const links = liveLinks(ctx).filter((l) => l.parent === id || l.target === id);
  const other = (l) => by(l.parent === id ? l.target : l.parent);
  const sorted = (ls) => ls.sort((a, b) => byDue(other(a), other(b)));
  const waits = sorted(links.filter((l) => l.relation === "depende de" && l.parent === id));
  const frees = sorted(links.filter((l) => l.relation === "depende de" && l.target === id));
  const rest = links.filter((l) => l.relation !== "depende de");

  const [kind, setKind] = useState("espera");
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const linked = new Set(links.map((l) => other(l).id));
  const matches = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const here = placeOf(me, by)?.id;
    return of("task")
      .filter((t) => t.id !== id && !linked.has(t.id))
      .filter((t) => {
        const text = fold(t.title + " " + (placeOf(t, by)?.title || ""));
        return words.every((w) => text.includes(w));
      })
      .sort(
        (a, b) =>
          Number(isOpen(b)) - Number(isOpen(a)) ||
          Number(placeOf(b, by)?.id === here) - Number(placeOf(a, by)?.id === here) ||
          byDue(a, b),
      )
      .slice(0, 6);
  }, [q, links.length, of("task").length]);

  const connect = (t) => {
    if (!t || busy) return;
    const data =
      kind === "espera"
        ? { parent: id, target: t.id, relation: "depende de" }
        : kind === "libera"
          ? { parent: t.id, target: id, relation: "depende de" }
          : { parent: id, target: t.id, relation: kind };
    save({ type: "link" }, data, () => {
      setQ("");
      setCursor(0);
    });
  };
  const keys = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = matches.length;
      if (n) setCursor((cursor + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      connect(matches[cursor]);
    } else if (e.key === "Escape" && q) {
      e.stopPropagation();
      setQ("");
    }
  };

  return (
    <section className="deps" aria-label={tr("Dependências")}>
      <div className="sectionTitle">
        <h3>{tr("Dependências")}</h3>
        {links.length > 0 && (
          <button type="button" className="ghostBtn" onClick={() => onMap(id)}>
            <Network aria-hidden="true" />
            {tr("Ver no mapa")}
          </button>
        )}
      </div>
      {links.length > 0 && (
        <div className="chain">
          <div>
            <h4>{tr("Espera por")}</h4>
            {waits.length ? (
              waits.map((l) => <Chip key={l.id} ctx={ctx} r={other(l)} link={l} />)
            ) : (
              <p className="hint">{tr("Nada")}</p>
            )}
          </div>
          <div className="self" aria-hidden="true">
            <span>{me?.title}</span>
          </div>
          <div>
            <h4>{tr("Libera")}</h4>
            {frees.length ? (
              frees.map((l) => <Chip key={l.id} ctx={ctx} r={other(l)} link={l} />)
            ) : (
              <p className="hint">{tr("Nada")}</p>
            )}
          </div>
        </div>
      )}
      {rest.map((l) => (
        <Chip
          key={l.id}
          ctx={ctx}
          r={other(l)}
          link={l}
          label={
            l.parent === id
              ? l.relation === "gera"
                ? tr("gera")
                : tr("substitui")
              : l.relation === "gera"
                ? tr("gerada por")
                : tr("substituída por")
          }
        />
      ))}
      <div className="linker">
        <select aria-label={tr("Tipo de ligação")} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="espera">{tr("Esta ficha espera por…")}</option>
          <option value="libera">{tr("Esta ficha libera…")}</option>
          <option value="gera">{tr("Esta ficha gera…")}</option>
          <option value="substitui">{tr("Esta ficha substitui…")}</option>
        </select>
        <div className="combo">
          <input
            role="combobox"
            aria-label={tr("Buscar ficha para ligar")}
            aria-expanded={matches.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={matches[cursor] ? listId + "-" + matches[cursor].id : undefined}
            placeholder={tr("Buscar ficha pelo nome")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setCursor(0);
            }}
            onKeyDown={keys}
          />
          {matches.length > 0 && (
            <ul id={listId} role="listbox" aria-label={tr("Fichas encontradas")}>
              {matches.map((t, i) => (
                <li
                  key={t.id}
                  id={listId + "-" + t.id}
                  role="option"
                  aria-selected={i === cursor}
                  onMouseEnter={() => setCursor(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    connect(t);
                  }}
                >
                  <i className={"dot st-" + statusKey(t.status)} aria-hidden="true" />
                  <span>
                    {t.title}
                    <small>{[placeOf(t, by)?.title, t.due && date(t.due)].filter(Boolean).join(" · ")}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {fold(q).trim() && !matches.length && <p className="hint">{tr("Nenhuma ficha encontrada.")}</p>}
        </div>
      </div>
    </section>
  );
}
