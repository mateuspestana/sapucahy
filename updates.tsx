// Progress log of a task or project: append-only entries written by the
// owner or by agents with the "log" right.
import React, { useState } from "react";
import { Bot, PenLine } from "lucide-react";
import { when, runtime } from "./lib";
import { Markdown } from "./markdown";
import { tr } from "./i18n";

export function Updates({ ctx, parent, limit = Infinity }: any) {
  const [text, setText] = useState("");
  const entries = ctx
    .of("update")
    .filter((u) => u.parent === parent)
    .sort((a, b) => b.updated.localeCompare(a.updated))
    .slice(0, limit);
  return (
    <section className="updates" aria-label={tr("Avanços")}>
      <form
        className="logForm"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim())
            ctx.send("log", { parent, text }, () => setText(""));
        }}
      >
        <label>
          {tr("Registrar avanço")}
          <textarea
            value={text}
            maxLength={12000}
            placeholder={tr("O que andou, o que travou, o que vem depois. Aceita Markdown.")}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                e.currentTarget.form.requestSubmit();
              }
            }}
          />
        </label>
        <button className="primary" disabled={ctx.busy || !text.trim()}>
          {tr("Registrar")}
        </button>
      </form>
      {entries.length === 0 ? (
        <p className="hint">{tr("Nenhum avanço registrado ainda.")}</p>
      ) : (
        <ol className="log">
          {entries.map((u) => {
            const agent = u.by?.source === "token";
            return (
              <li key={u.id}>
                <header>
                  {agent ? <Bot aria-hidden="true" /> : <PenLine aria-hidden="true" />}
                  <strong>{u.by?.name || runtime.owner}</strong>
                  <small>
                    {[agent && u.by.client, agent && (u.by.model || tr("modelo não informado")), when(u.updated)]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </header>
                <Markdown text={u.text} />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
