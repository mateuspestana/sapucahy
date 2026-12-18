// Kanban board with pointer-based drag (mouse immediately, touch after a
// long press so the page still scrolls) and the status menu as the keyboard path.
import React, { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { status, statusKey, date, initials } from "./lib";
import { StatusMenu, StatusDot } from "./status";
import { tr } from "./i18n";

type Drag = { id: string; x: number; y: number; w: number; dx: number; dy: number; over?: string };

export function Board({ ctx, items, statuses, InlineChecks }) {
  const { by, edit, save, add, root, cfg } = ctx;
  const [drag, setDrag] = useState<Drag | null>(null);
  const pending = useRef<any>(null);

  const columnAt = (x, y) =>
    (document.elementFromPoint(x, y)?.closest("[data-column]") as HTMLElement)?.dataset.column;

  function start(e: React.PointerEvent, t) {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button,summary,input,a,label")) return;
    const card = e.currentTarget as HTMLElement;
    const box = card.getBoundingClientRect();
    const begin = () => {
      card.setPointerCapture?.(e.pointerId);
      setDrag({ id: t.id, x: e.clientX, y: e.clientY, w: box.width, dx: e.clientX - box.left, dy: e.clientY - box.top, over: t.status });
    };
    pending.current = { x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse", timer: 0, begin };
    if (e.pointerType !== "mouse") pending.current.timer = setTimeout(begin, 280);
  }
  function move(e: React.PointerEvent) {
    const p = pending.current;
    if (!drag && p) {
      const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6;
      if (far && p.touch) {
        clearTimeout(p.timer);
        pending.current = null;
      } else if (far) p.begin();
      return;
    }
    if (!drag) return;
    e.preventDefault();
    setDrag({ ...drag, x: e.clientX, y: e.clientY, over: columnAt(e.clientX, e.clientY) });
  }
  function end() {
    clearTimeout(pending.current?.timer);
    pending.current = null;
    if (!drag) return;
    const t = by(drag.id);
    if (drag.over && drag.over !== t.status && status.includes(drag.over)) save(t, { status: drag.over });
    setDrag(null);
  }

  const card = (t, ghost = false) => (
    <div
      key={t.id + (ghost ? "-ghost" : "")}
      className={"card" + (ghost ? " ghost" : "") + (drag?.id === t.id && !ghost ? " lifted" : "")}
      data-row={ghost ? undefined : t.id}
      style={ghost ? { left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w } : undefined}
      onPointerDown={ghost ? undefined : (e) => start(e, t)}
      onPointerMove={ghost ? undefined : move}
      onPointerUp={ghost ? undefined : end}
      onPointerCancel={ghost ? undefined : end}
      aria-hidden={ghost || undefined}
    >
      <button className="cardTitle" data-focus onClick={() => edit(t)}>
        {t.title}
      </button>
      {t.next && <p>{t.next}</p>}
      <InlineChecks task={t} ctx={ctx} />
      <div className="cardMeta">
        <StatusMenu compact label={tr("Status de {title}", { title: t.title })} value={t.status} disabled={ctx.busy} onChange={(s) => save(t, { status: s })} />
        {t.due && <span className={"due" + (t.due < ctx.day ? " late" : "")}>{date(t.due)}</span>}
        {t.owner ? (
          <span className="who" title={t.owner}>
            {initials(t.owner)}
          </span>
        ) : (
          <small>{by(t.parent)?.title}</small>
        )}
      </div>
    </div>
  );

  return (
    <div className={"board" + (drag ? " dragging" : "")}>
      {statuses
        .filter((st) => !cfg.status || st === cfg.status)
        .map((st) => {
          const list = items.filter((t) => t.status === st);
          return (
            <section key={st} data-column={st} className={drag?.over === st && drag.over !== by(drag.id)?.status ? "target" : ""} aria-label={tr(st)}>
              <h2>
                <StatusDot value={st} />
                {tr(st)}
                <small>{list.length}</small>
              </h2>
              {list.map((t) => card(t))}
              <button
                className="addCard"
                onClick={() =>
                  add("task", {
                    status: st,
                    collection: root?.type === "collection" ? root.id : undefined,
                  })
                }
              >
                <Plus aria-hidden="true" />
                {tr("Ficha")}
              </button>
            </section>
          );
        })}
      {drag && card(by(drag.id), true)}
    </div>
  );
}

