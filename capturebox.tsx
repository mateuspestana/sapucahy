// Quick capture with natural-language parsing and editable chips.
import React, { useMemo, useState } from "react";
import { CalendarDays, Folder, User, Star, ArrowRight, X } from "lucide-react";
import { parseCapture, describeDay } from "./capture.mjs";
import { today, options } from "./lib";

const ICONS = { due: CalendarDays, project: Folder, owner: User, priority: Star, next: ArrowRight };
const LABEL = { due: "Prazo", project: "Projeto", owner: "Responsável", priority: "Prioridade", next: "Próxima ação" };

export function CaptureBox({ ctx, parent: initial }: any) {
  const [text, setText] = useState("");
  const [ignore, setIgnore] = useState<string[]>([]);
  const [parent, setParent] = useState(initial || ctx.projects[0]?.id);
  const day = today();
  const places = useMemo(
    () =>
      ctx.projects.map((p) => ({
        ...p,
        path: ctx.ancestors(p).map((a) => a.title).join(" / "),
      })),
    [ctx.projects],
  );
  const parsed = parseCapture(text, { today: day, projects: places, ignore });
  const target = parsed.project?.id || parent;
  const describe = (t) =>
    t.kind === "due"
      ? describeDay(t.value, day)
      : t.kind === "project"
        ? parsed.project
          ? parsed.project.path
          : parsed.candidates.length > 1
            ? "ambíguo: " + parsed.candidates.map((c) => c.title).join(", ")
            : "não encontrado"
        : t.kind === "priority"
          ? "hoje"
          : t.value;
  const submit = (e) => {
    e.preventDefault();
    if (!parsed.title) return;
    ctx.send("changes", {
      type: "task",
      data: {
        title: parsed.title,
        parent: target,
        status: "A fazer",
        inbox: true,
        ...(parsed.due && { due: parsed.due }),
        ...(parsed.owner && { owner: parsed.owner }),
        ...(parsed.next && { next: parsed.next }),
        ...(parsed.priority && { priority: day }),
      },
    });
  };
  return (
    <>
      <h2>Capturar</h2>
      <form onSubmit={submit} className="capture">
        <label>
          O que precisa ser feito?
          <input
            autoFocus
            name="title"
            required
            maxLength={600}
            value={text}
            autoComplete="off"
            aria-describedby="capture-hint"
            placeholder="Revisar contrato sexta #Projeto @Ana ! +pedir minuta"
            onChange={(e) => {
              setText(e.target.value);
              if (!e.target.value) setIgnore([]);
            }}
          />
        </label>
        <p id="capture-hint" className="hint">
          Datas em português (amanhã, sexta, dia 20, 20/12, em 3 dias), <kbd>#</kbd> projeto,{" "}
          <kbd>@</kbd> responsável, <kbd>!</kbd> prioridade de hoje, <kbd>+</kbd> próxima ação.
        </p>
        {parsed.tokens.length > 0 && (
          <ul className="chips" aria-label="Interpretação">
            {parsed.tokens.map((t) => {
              const I = ICONS[t.kind];
              const bad = t.kind === "project" && !parsed.project;
              return (
                <li key={t.kind} className={bad ? "warn" : ""}>
                  <I aria-hidden="true" />
                  <span>
                    <small>{LABEL[t.kind]}</small> {describe(t)}
                  </span>
                  <button
                    type="button"
                    aria-label={"Manter “" + t.text + "” no título"}
                    title="Manter no título"
                    onClick={() => setIgnore([...ignore, t.kind])}
                  >
                    <X aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {parsed.title && text && parsed.title !== text.trim() && (
          <p className="preview">
            <small>Título</small> {parsed.title}
          </p>
        )}
        {!parsed.project && (
          <label>
            Local
            <select value={parent} onChange={(e) => setParent(e.target.value)}>
              {options(places.map((p) => ({ id: p.id, title: p.path })))}
            </select>
          </label>
        )}
        <div className="actions">
          <button className="primary" disabled={ctx.busy || !parsed.title}>
            Capturar
          </button>
          <small>A ficha entra na Entrada para você organizar depois.</small>
        </div>
      </form>
    </>
  );
}
