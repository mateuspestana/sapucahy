// CSV import wizard: file → column mapping → status mapping → preview → import.
import React, { useMemo, useState } from "react";
import { Upload, Undo2 } from "lucide-react";
import { parseCsv, guessField, guessStatus, toDate, toFieldValue } from "./csv.mjs";
import { status, date } from "./lib";
import { StatusDot } from "./status";

const FIXED = {
  "": "Ignorar",
  title: "Título",
  status: "Status",
  owner: "Responsável",
  due: "Prazo",
  follow: "Cobrar em",
  next: "Próxima ação",
  notes: "Notas",
};

export function Importer({ ctx, collection }) {
  const [file, setFile] = useState<{ name: string; header: string[]; rows: string[][] } | null>(null);
  const [map, setMap] = useState<string[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [done, setDone] = useState<any>(null);
  const fields = collection.fields || [];
  const targets = {
    ...FIXED,
    ...Object.fromEntries(fields.map((f) => ["extra." + f.name, f.name + " (campo)"])),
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
          else problems.push(`Linha ${n + 1}: data não reconhecida “${v}”`);
        } else if (target.startsWith("extra.")) {
          const field = fields.find((f) => "extra." + f.name === target);
          const value = toFieldValue(field, v);
          if (value === undefined) problems.push(`Linha ${n + 1}: “${v}” não serve para ${field.name}`);
          else (row.extra ??= {})[field.name] = value;
        } else row[target] = target === "title" ? v.slice(0, 180) : v.slice(0, 12000);
      });
      return row;
    });
    const missing = rows.filter((r) => !r.title).length;
    if (missing) problems.unshift(missing + " linha(s) sem título serão ignoradas");
    return { rows: rows.filter((r) => r.title), problems };
  }, [file, map, statusMap]);

  if (done)
    return (
      <>
        <h2>Importação concluída</h2>
        <p>
          {done.count} fichas entraram em {collection.title}. A importação aparece como um único evento no histórico.
        </p>
        <div className="actions">
          <button className="primary" onClick={ctx.close}>
            Ver coleção
          </button>
          <button
            disabled={ctx.busy}
            onClick={() =>
              ctx.send("import/" + done.batch + "/undo", {}, (r) => setDone({ ...done, undone: r }))
            }
          >
            <Undo2 aria-hidden="true" />
            Desfazer importação
          </button>
        </div>
        {done.undone && (
          <p role="status">
            {done.undone.archived} fichas arquivadas
            {done.undone.kept.length ? ", " + done.undone.kept.length + " mantidas porque já foram editadas." : "."}
          </p>
        )}
      </>
    );

  return (
    <>
      <h2>Importar CSV em {collection.title}</h2>
      <p className="hint">
        Funciona com exportações do Notion, Trello, Todoist e planilhas. Nada é gravado antes da confirmação, e tudo entra numa só transação.
      </p>
      <label className="file">
        <Upload aria-hidden="true" />
        {file ? file.name + " · " + file.rows.length + " linhas" : "Escolher arquivo .csv"}
        <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files[0] && load(e.target.files[0])} />
      </label>
      {file && (
        <>
          <h3>Colunas</h3>
          <div className="mapping">
            {file.header.map((h, i) => (
              <label key={i}>
                <span>
                  {h || "Coluna " + (i + 1)}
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
              <h3>Status</h3>
              <div className="mapping">
                {rawStatuses.map((raw) => (
                  <label key={raw}>
                    <span>{raw}</span>
                    <select value={statusOf(raw)} onChange={(e) => setStatusMap({ ...statusMap, [raw]: e.target.value })}>
                      {status.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </>
          )}
          <h3>Prévia</h3>
          {col("title") < 0 ? (
            <p role="alert">Escolha qual coluna é o título.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Status</th>
                    <th>Responsável</th>
                    <th>Prazo</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 6).map((r, i) => (
                    <tr key={i}>
                      <td>{r.title}</td>
                      <td>
                        <StatusDot value={r.status || "A fazer"} /> {r.status || "A fazer"}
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
              <summary>{problems.length} aviso(s)</summary>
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
              Importar {rows.length} fichas
            </button>
            {rows.length > 2000 && <small>Limite de 2000 linhas por importação.</small>}
          </div>
        </>
      )}
    </>
  );
}
