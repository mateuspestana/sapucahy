// Guided weekly review: one step at a time, each with quick actions.
import React, { useState } from "react";
import { Check, ArrowRight, Archive, Inbox } from "lucide-react";
import { useData, date, when, today, Empty } from "./lib";
import { StatusDot } from "./status";
import { tr } from "./i18n";

const STEPS = [
  ["inbox", "Esvaziar a Entrada", "Decida o destino de cada captura: organize, defina a próxima ação ou arquive."],
  ["projects", "Projetos sem próxima ação", "Todo projeto aberto precisa de um passo concreto. Defina um ou arquive o projeto."],
  ["staleTasks", "Fichas paradas", "Sem alteração nem avanço registrado no período. Ainda fazem sentido?"],
  ["followUps", "Cobranças vencidas", "Coisas na mão de outra pessoa que já deveriam ter voltado."],
  ["overdue", "Prazos atrasados", "Renegocie, conclua ou ajuste o prazo."],
  ["upcoming", "Próximos 7 dias", "O que vence nesta semana. Agende blocos de trabalho para o que importa."],
  ["blocked", "Bloqueios e impacto", "Fichas bloqueadas e tudo o que depende delas."],
].map(([key, title, help]) => [key, tr(title), tr(help)]);

function NextAction({ ctx, record }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="inlineForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        if (record.type === "project")
          ctx.send("changes", {
            type: "task",
            data: { title: value.trim(), next: value.trim(), parent: record.id, status: "A fazer" },
          }, () => setValue(""));
        else ctx.save(record, { next: value.trim() }, () => setValue(""));
      }}
    >
      <input
        aria-label={tr("Próxima ação para {title}", { title: record.title })}
        placeholder={tr("Próxima ação")}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <button disabled={!value.trim() || ctx.busy}>{tr("Definir")}</button>
    </form>
  );
}

function Item({ ctx, r, children = null }: any) {
  const parent = ctx.by(r.parent);
  return (
    <li className="reviewItem">
      <div className="grow">
        <button className="title" onClick={() => (r.type === "task" ? ctx.edit(r) : ctx.pick(r.id))}>
          {r.type === "task" && <StatusDot value={r.status} />}
          {r.title}
        </button>
        <small>
          {[parent?.title, r.owner, r.due && tr("prazo {date}", { date: date(r.due) }), r.follow && tr("cobrar {date}", { date: date(r.follow) }), tr("atualizada {when}", { when: when(r.updated, { dateStyle: "short" }) })]
            .filter(Boolean)
            .join(" · ")}
        </small>
        {children}
      </div>
      <div className="actions">
        {r.inbox && (
          <button onClick={() => ctx.save(r, { inbox: false })}>
            <Inbox aria-hidden="true" />
            {tr("Organizada")}
          </button>
        )}
        {r.type === "task" && (
          <button onClick={() => ctx.save(r, { archived: true })}>
            <Archive aria-hidden="true" />
            {tr("Arquivar")}
          </button>
        )}
      </div>
      {(r.type === "project" || !r.next) && <NextAction ctx={ctx} record={r} />}
    </li>
  );
}

export function Review({ ctx }) {
  const review = useData("review");
  const [step, setStep] = useState(0);
  const data = review.data;
  if (!data) return <p className="hint">{review.error ? tr("Não foi possível carregar a revisão.") : tr("Carregando…")}</p>;
  const [key, title, help] = STEPS[step];
  const list = data[key] || [];
  return (
    <div className="review">
      <p className="lede">
        {data.lastReview
          ? tr("Última revisão em {date}.", { date: when(data.lastReview, { dateStyle: "long" }) })
          : tr("Primeira revisão por aqui.")}{" "}
        {tr("Passe por cada etapa; as mudanças valem na hora.")}
      </p>
      <ol className="steps" aria-label={tr("Etapas da revisão")}>
        {STEPS.map(([k, label], i) => (
          <li key={k}>
            <button
              aria-current={i === step ? "step" : undefined}
              className={i === step ? "current" : ""}
              onClick={() => setStep(i)}
            >
              <span className="count">{data[k].length}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>
      <section aria-labelledby="review-step">
        <h2 id="review-step">{title}</h2>
        <p className="hint">{help}</p>
        {list.length === 0 ? (
          <Empty title={tr("Nada aqui.")}>{tr("Siga para a próxima etapa.")}</Empty>
        ) : (
          <ul className="reviewList">
            {key === "blocked"
              ? list.map(({ task, affects }) => (
                  <Item key={task.id} ctx={ctx} r={task}>
                    <p className="impact">
                      {affects.length
                        ? tr("Segura {n} ficha: {list}|Segura {n} fichas: {list}", { n: affects.length, list: affects.map((a) => a.title).join(", ") })
                        : tr("Nada depende dela.")}
                    </p>
                  </Item>
                ))
              : list.map((r) => <Item key={r.id} ctx={ctx} r={r} />)}
          </ul>
        )}
      </section>
      <div className="actions stepNav">
        {step > 0 && <button onClick={() => setStep(step - 1)}>{tr("Etapa anterior")}</button>}
        {step < STEPS.length - 1 ? (
          <button className="primary" onClick={() => setStep(step + 1)}>
            {tr("Próxima etapa")}
            <ArrowRight aria-hidden="true" />
          </button>
        ) : (
          <button
            className="primary"
            disabled={ctx.busy}
            onClick={() => ctx.send("review/done", {}, () => { setStep(0); review.refetch(); })}
          >
            <Check aria-hidden="true" />
            {tr("Concluir revisão de {date}", { date: date(today(), { day: "numeric", month: "long" }) })}
          </button>
        )}
      </div>
    </div>
  );
}
