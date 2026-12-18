// CSV import wizard: file → column mapping → status mapping → preview → import.
import React, { useMemo, useState } from "react";
import { Upload, Undo2 } from "lucide-react";
import { parseCsv, guessField, guessStatus, toDate, toFieldValue } from "./csv.mjs";
import { status, date } from "./lib";
import { StatusDot } from "./status";
import { tr } from "./i18n";

const FIXED = {
  "": tr("Ignorar"),
  title: tr("Título"),
  status: tr("Status"),
  owner: tr("Responsável"),
  due: tr("Prazo"),
  follow: tr("Cobrar em"),
  next: tr("Próxima ação"),
  notes: tr("Notas"),
};

export function Importer({ ctx, collection }) {
  const [file, setFile] = useState<{ name: string; header: string[]; rows: string[][] } | null>(null);
  const [map, setMap] = useState<string[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [done, setDone] = useState<any>(null);
  const fields = collection.fields || [];
  const targets = {
    ...FIXED,
    ...Object.fromEntries(fields.map((f) => ["extra." + f.name, tr("{name} (campo)", { name: f.name })])),
  };

  async function load(f: File) {
    const { header, rows } = parseCsv(await f.text());
    const used = new Set();
    const guess = header.map((h) => {
      const g = guessField(h, fields);
      if (!g || used.has(g)) return "";
      used.add(g);
      return g;
    });
    setFile({ name: f.name, header, rows });
    setMap(guess);
    setDone(null);
  }

  const col = (key) => map.indexOf(key);
  const rawStatuses = useMemo(() => {
    const i = col("status");
    return i < 0 || !file ? [] : [...new Set(file.rows.map((r) => (r[i] || "").trim()).filter(Boolean))];
  }, [file, map]);
  const statusOf = (raw) => statusMap[raw] ?? (guessStatus(raw) || "A fazer");

  const { rows, problems } = useMemo(() => {
    if (!file) return { rows: [], problems: [] };
    const problems: string[] = [];
    const rows = file.rows.map((cells, n) => {
      const row: any = {};
      map.forEach((target, i) => {
        const v = (cells[i] ?? "").trim();
        if (!target || !v) return;
        if (target === "status") row.status = statusOf(v);
        else if (target === "due" || target === "follow") {
          const d = toDate(v);
          if (d) row[target] = d;
          else problems.push(tr("Linha {n}: data não reconhecida “{value}”", { n: n + 1, value: v }));
        } else if (target.startsWith("extra.")) {
          const field = fields.find((f) => "extra." + f.name === target);
          const value = toFieldValue(field, v);
          if (value === undefined) problems.push(tr("Linha {n}: “{value}” não serve para {field}", { n: n + 1, value: v, field: field.name }));
          else (row.extra ??= {})[field.name] = value;
        } else row[target] = target === "title" ? v.slice(0, 180) : v.slice(0, 12000);
      });
      return row;
    });
    const missing = rows.filter((r) => !r.title).length;
    if (missing) problems.unshift(tr("{n} linha sem título será ignorada|{n} linhas sem título serão ignoradas", { n: missing }));
    return { rows: rows.filter((r) => r.title), problems };
  }, [file, map, statusMap]);

  if (done)
    return (
      <>
        <h2>{tr("Importação concluída")}</h2>
        <p>
          {tr("{n} ficha entrou em {name}.|{n} fichas entraram em {name}.", { n: done.count, name: collection.title })}{" "}
          {tr("A importação aparece como um único evento no histórico.")}
        </p>
        <div className="actions">
          <button className="primary" onClick={ctx.close}>
            {tr("Ver coleção")}
          </button>
          <button
            disabled={ctx.busy}
            onClick={() =>
              ctx.send("import/" + done.batch + "/undo", {}, (r) => setDone({ ...done, undone: r }))
            }
          >
            <Undo2 aria-hidden="true" />
            {tr("Desfazer importação")}
          </button>
        </div>
        {done.undone && (
          <p role="status">
            {tr("{n} ficha arquivada|{n} fichas arquivadas", { n: done.undone.archived })}
            {done.undone.kept.length ? ", " + tr("{n} mantida porque já foi editada.|{n} mantidas porque já foram editadas.", { n: done.undone.kept.length }) : "."}
          </p>
        )}
      </>
    );

  return (
    <>
      <h2>{tr("Importar CSV em {name}", { name: collection.title })}</h2>
      <p className="hint">
        {tr("Funciona com exportações do Notion, Trello, Todoist e planilhas. Nada é gravado antes da confirmação, e tudo entra numa só transação.")}
      </p>
      <label className="file">
        <Upload aria-hidden="true" />
        {file ? file.name + " · " + tr("{n} linha|{n} linhas", { n: file.rows.length }) : tr("Escolher arquivo .csv")}
        <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files[0] && load(e.target.files[0])} />
      </label>
      {file && (
        <>
          <h3>{tr("Colunas")}</h3>
          <div className="mapping">
            {file.header.map((h, i) => (
              <label key={i}>
                <span>
                  {h || tr("Coluna {n}", { n: i + 1 })}
                  <small>{file.rows[0]?.[i]?.slice(0, 40) || "—"}</small>
                </span>
                <select
                  value={map[i] || ""}
                  onChange={(e) => setMap(map.map((m, j) => (j === i ? e.target.value : m === e.target.value && e.target.value ? "" : m)))}
                >
                  {Object.entries(targets).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {rawStatuses.length > 0 && (
            <>
              <h3>{tr("Status")}</h3>
              <div className="mapping">
                {rawStatuses.map((raw) => (
                  <label key={raw}>
                    <span>{raw}</span>
                    <select value={statusOf(raw)} onChange={(e) => setStatusMap({ ...statusMap, [raw]: e.target.value })}>
                      {status.map((s) => (
                        <option key={s} value={s}>{tr(s)}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </>
          )}
          <h3>{tr("Prévia")}</h3>
          {col("title") < 0 ? (
            <p role="alert">{tr("Escolha qual coluna é o título.")}</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{tr("Título")}</th>
                    <th>{tr("Status")}</th>
                    <th>{tr("Responsável")}</th>
                    <th>{tr("Prazo")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 6).map((r, i) => (
                    <tr key={i}>
                      <td>{r.title}</td>
                      <td>
                        <StatusDot value={r.status || "A fazer"} /> {tr(r.status || "A fazer")}
                      </td>
                      <td>{r.owner || "—"}</td>
                      <td>{date(r.due)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {problems.length > 0 && (
            <details className="problems">
              <summary>{tr("{n} aviso|{n} avisos", { n: problems.length })}</summary>
              <ul>
                {problems.slice(0, 50).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={ctx.busy || !rows.length || rows.length > 2000}
              onClick={() => ctx.send("import", { collection: collection.id, rows }, (r) => setDone(r))}
            >
              {tr("Importar {n} ficha|Importar {n} fichas", { n: rows.length })}
            </button>
            {rows.length > 2000 && <small>{tr("Limite de 2000 linhas por importação.")}</small>}
          </div>
        </>
      )}
    </>
  );
}
