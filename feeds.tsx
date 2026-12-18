// Read-only iCal addresses for Calendar apps (prazos, blocos e previsões).
import React, { useState } from "react";
import { CalendarPlus, Copy } from "lucide-react";
import { useData, when, Dialog } from "./lib";

export function Feeds({ ctx }) {
  const feeds = useData("feeds");
  const [created, setCreated] = useState("");
  const spaces = ctx.of("space");
  return (
    <section aria-labelledby="feeds-title">
      <h2 id="feeds-title">Calendários (iCal)</h2>
      <p className="hint">
        Assine no Calendário do iPhone, do Mac ou em outro app: prazos viram eventos de dia inteiro, blocos de trabalho
        aparecem com horário e recorrências previstas entram para os próximos 180 dias. É somente leitura.
      </p>
      {(feeds.data || []).map((f) => (
        <div className="line" key={f.id}>
          <div className="grow">
            {f.name}
            <small>
              {f.spaces.map((id) => ctx.by(id)?.title || "Space removido").join(", ")}
              {f.private ? " · inclui áreas privadas" : ""} · criado em {when(f.created, { dateStyle: "short" })}
            </small>
          </div>
          {f.revoked ? (
            <small>Revogado</small>
          ) : (
            <button onClick={() => ctx.send("feeds/" + f.id + "/revoke", {}, () => feeds.refetch())}>Revogar</button>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            d = new FormData(form);
          ctx.send(
            "feeds/new",
            {
              name: d.get("name"),
              spaces: spaces.filter((s) => d.get("space-" + s.id)).map((s) => s.id),
              private: !!d.get("private"),
            },
            (r) => {
              setCreated(location.origin + r.path);
              form.reset();
              feeds.refetch();
            },
          );
        }}
      >
        <label>
          Nome do calendário
          <input required name="name" maxLength={180} placeholder="Planner" />
        </label>
        <fieldset>
          <legend>Spaces incluídos</legend>
          {spaces.map((s) => (
            <label className="inline" key={s.id}>
              <input type="checkbox" name={"space-" + s.id} defaultChecked={!s.private} />
              {s.title}
            </label>
          ))}
        </fieldset>
        <label className="inline">
          <input type="checkbox" name="private" />
          Incluir projetos privados (quem tiver o endereço verá esses itens)
        </label>
        <button className="primary">
          <CalendarPlus aria-hidden="true" />
          Gerar endereço
        </button>
      </form>
      {created && (
        <Dialog close={() => setCreated("")}>
          <h2>Endereço do calendário</h2>
          <p>Guarde este endereço: ele funciona como senha e só aparece agora. Para cortar o acesso, revogue-o.</p>
          <textarea readOnly value={created} aria-label="Endereço do calendário" />
          <div className="actions">
            <button className="primary" onClick={() => navigator.clipboard.writeText(created)}>
              <Copy aria-hidden="true" />
              Copiar
            </button>
            <a href={created.replace(/^https?:/, "webcal:")}>Abrir no app de calendário</a>
          </div>
        </Dialog>
      )}
    </section>
  );
}
