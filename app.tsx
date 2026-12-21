import React, { useEffect, useRef, useState as state } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { useReactTable, getCoreRowModel } from "@tanstack/react-table";
const Graph = React.lazy(() => import("./graph"));
import "@fontsource-variable/manrope";
import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/piazzolla/opsz.css";
import {
  Sun,
  Moon,
  SunMoon,
  Inbox,
  CalendarDays,
  Users,
  Search,
  Plus,
  ChevronRight,
  PanelLeft,
  History,
  Bot,
  CheckCheck,
  LogOut,
  X,
  ArrowUp,
  ArrowDown,
  Star,
  Network,
  KanbanSquare,
  Table2,
  Layers,
  Folder,
  Settings2,
  Clock3,
  ArrowRight,
  ClipboardCheck,
  Upload,
  Keyboard,
  Eye,
  PencilLine,
  Download,
  Languages,
} from "lucide-react";
import "./style.css";
import {
  type Row,
  type Theme,
  qc,
  request,
  useData,
  when,
  local,
  today,
  plus,
  date,
  zoned,
  status,
  isOpen,
  byDue,
  options,
  Button,
  Dialog,
  Empty,
  runtime,
  transition,
  applyTheme,
  savedTheme,
  initials,
} from "./lib";
import { StatusMenu } from "./status";
import { statusKey as statusKeyOf } from "./lib";
import { Markdown } from "./markdown";
import { Updates } from "./updates";
import { CaptureBox } from "./capturebox";
import { Review } from "./review";
import { Importer } from "./importer";
import { Dependencies } from "./deps";
import { Feeds } from "./feeds";
import { Board } from "./board";
import { Palette, ShortcutHelp, useShortcuts, type Command } from "./palette";
import { tr, tj, lang, languages, setLang, collation } from "./i18n";

applyTheme(savedTheme());
const fixed = {
  title: tr("Ficha"),
  status: tr("Status"),
  owner: tr("Responsável"),
  due: tr("Prazo"),
  next: tr("Próxima ação"),
  updated: tr("Atualização"),
  follow: tr("Cobrar em"),
};
const icons = {
  Tabela: Table2,
  Quadro: KanbanSquare,
  Calendário: CalendarDays,
  Grafo: Network,
  Histórico: History,
  Resumo: Layers,
  "Próximos passos": ArrowRight,
};
const templates = {
  Software: [
    "Resumo",
    "Quadro",
    "Tabela",
    "Grafo",
    "Próximos passos",
    "Calendário",
    "Histórico",
  ],
  Pesquisa: [
    "Resumo",
    "Tabela",
    "Próximos passos",
    "Grafo",
    "Calendário",
    "Quadro",
    "Histórico",
  ],
  Orientações: [
    "Resumo",
    "Calendário",
    "Próximos passos",
    "Tabela",
    "Quadro",
    "Grafo",
    "Histórico",
  ],
};
const screens = {
  Hoje: Sun,
  "Próximos dias": CalendarDays,
  Entrada: Inbox,
  "Na mão de quem?": Users,
  Revisão: ClipboardCheck,
  Mapa: Network,
  "Visão geral": Layers,
  Sugestões: CheckCheck,
  Histórico: History,
  Agentes: Bot,
};
const footerScreens = ["Sugestões", "Histórico", "Agentes"];
// Dialog titles per record type: [creating, editing].
const headings = {
  space: ["Novo Space", "Editar Space"],
  project: ["Novo projeto", "Editar projeto"],
  collection: ["Nova coleção", "Editar coleção"],
  task: ["Nova ficha", "Editar ficha"],
  block: ["Novo bloco de trabalho", "Editar bloco de trabalho"],
  link: ["Nova relação", "Editar relação"],
  view: ["Nova visualização", "Editar visualização"],
  capture: ["Nova captura", "Editar captura"],
};
const themeName = { auto: "automático", light: "claro", dark: "escuro" };
// Translated labels for stored Portuguese values (status, blocks, templates…).
const labelled = (values: string[]) => values.map((v) => ({ id: v, title: tr(v) }));
function LanguagePicker() {
  return (
    <label className="langPicker">
      <Languages aria-hidden="true" />
      <select aria-label={tr("Idioma")} value={lang} onChange={(e) => setLang(e.target.value)}>
        {languages.map((l) => (
          <option key={l.code} value={l.code} lang={l.tag}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Login({ setup }) {
  const [error, set] = state("");
  return (
    <main className="login">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await request(
              "login",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            qc.clear();
            location.reload();
          } catch (e) {
            set(e.message);
          }
        }}
      >
        <img width="64" src="/star.svg" alt="" />
        <h1>Sapucahy</h1>
        <p>{setup ? tr("Prepare seu espaço pessoal.") : tr("Entre para continuar.")}</p>
        {setup && (
          <label>
            {tr("Código de ativação")}
            <input required name="code" autoComplete="off" />
          </label>
        )}
        <label>
          {setup ? tr("Crie sua senha · mínimo 12 caracteres") : tr("Senha")}
          <input
            name="password"
            type="password"
            required
            minLength={12}
            autoComplete={setup ? "new-password" : "current-password"}
          />
        </label>
        <button className="primary">
          {setup ? tr("Criar minha conta") : tr("Entrar")}
        </button>
        <p role="alert">{error}</p>
        <LanguagePicker />
      </form>
    </main>
  );
}
function App() {
  const session = useData("session");
  if (session.error)
    return (
      <main className="login">
        <p role="alert">
          {tr("Sem conexão com o servidor.")}{" "}
          <button onClick={() => session.refetch()}>{tr("Tentar novamente")}</button>
        </p>
      </main>
    );
  if (!session.data) return null;
  runtime.tz = session.data.timezone || runtime.tz;
  const owner = session.data.owner || "Proprietário";
  runtime.owner = owner === "Proprietário" ? tr(owner) : owner;
  return session.data.logged ? (
    <Planner />
  ) : (
    <Login setup={session.data.setup} />
  );
}
const defaultView = {
  columns: ["title", "status", "owner", "due", "next"],
  sort: "title",
  desc: false,
  filter: "",
  group: "",
  status: "",
  mode: "Tabela",
};
function Planner() {
  const records = useData("records"),
    events = useData("history"),
    agents = useData("agents"),
    suggestions = useData("proposals");
  const rows: Row[] = records.data || [],
    live = rows.filter((r) => !r.archived);
  const by = (id): Row => rows.find((r) => r.id === id);
  const ancestors = (r: Row) => {
    let a: Row[] = [];
    while (r) {
      a.unshift(r);
      r = by(r.parent);
    }
    return a;
  };
  const of = (type) => live.filter((r) => r.type === type);
  const [place, goTo] = state("Hoje"),
    [tab, tabTo] = state(""),
    [drawer, toggle] = state(false),
    [modal, show] = state<any>(null),
    [error, warn] = state(""),
    [busy, setBusy] = state(false),
    [deep, setDeep] = state(true),
    [mapFocus, setMapFocus] = state(""),
    [cfg, config] = state<any>(defaultView),
    [closed, collapse] = state({}),
    [theme, setTheme] = state<Theme>(savedTheme());
  const root = by(place),
    space = ancestors(root)[0],
    trail = ancestors(root);
  const projects = live.filter((r) => ["space", "project"].includes(r.type));
  const main = place === "Visão geral" || root;
  const blocks =
    root?.blocks || templates[root?.template] || templates.Software;
  const modes =
    root?.type === "collection"
      ? ["Tabela", "Quadro", "Calendário"]
      : root
        ? blocks.filter((k) => k !== "Grafo" || ["project", "space"].includes(root.type))
        : Object.keys(icons).slice(0, 3);

  const mode = tab || modes[0];
  const tasks = of("task"),
    open = tasks.filter((r) => isOpen(r));
  const items = tasks.filter((t) =>
    !root || root.type === "collection"
      ? !root || t.collection === place
      : t.parent === place || (deep && ancestors(t).includes(root)),
  );
  const work = of("block").filter((b) => tasks.includes(by(b.parent)));
  const pending = (suggestions.data || []).filter(
    (p) => p.state === "pendente",
  );
  const close = () => {
    show(null);
    warn("");
  };
  const edit = (r, extra = {}) => {
    warn("");
    show({ ...r, ...extra });
    toggle(false);
  };
  const add = (type, attrs = {}) =>
    edit({
      type,
      parent:
        root?.type === "collection" ? root.parent : root?.id || projects[0]?.id,
      ...attrs,
    });
  const newTask = (attrs = {}) =>
    add("task", {
      collection: root?.type === "collection" ? place : undefined,
      status: status[0],
      ...attrs,
    });
  const pick = (id) =>
    transition(() => {
      if (decodeURIComponent(location.hash.slice(1)) !== id)
        history.pushState(null, "", "#" + encodeURIComponent(id));
      goTo(id);
      tabTo("");
      config(defaultView);
      toggle(false);
      setDeep(true);
      close();
    });
  useEffect(() => {
    const hash = () => {
      try {
        pick(decodeURIComponent(location.hash.slice(1) || "Hoje"));
      } catch {
        pick("Hoje");
      }
    };
    hash();
    window.addEventListener("hashchange", hash);
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  const capture = () => add(projects.length ? "capture" : "space");
  useShortcuts(!modal, {
    palette: () => show({ type: "search" }),
    capture,
    help: () => show({ type: "shortcuts" }),
    go: (p) => pick(p),
    open: (id) => by(id) && edit(by(id)),
    done: (id) => by(id)?.type === "task" && save(by(id), { status: "Concluído" }),
    status: (id, i) => by(id)?.type === "task" && status[i] && save(by(id), { status: status[i] }),
    priority: (id) => {
      const r = by(id);
      if (r?.type === "task")
        save(r, { priority: r.priority === today() ? "" : today() });
    },
  });
  async function send(url, data = {}, done: any = close) {
    if (busy) return;
    setBusy(true);
    warn("");
    try {
      const r = await request(url, data);
      await qc.invalidateQueries();
      done(r);
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  function save(r, data, done?: any) {
    return send(
      "changes",
      { type: r.type, id: r.id, version: r.version, data },
      done,
    );
  }
  function tree(parent?: string, depth = 0) {
    return live
      .filter(
        (r) =>
          r.parent === parent &&
          ["project", "space", "collection"].includes(r.type),
      )
      .map((r) => {
        let kids = live.some(
          (k) =>
            k.parent === r.id && ["project", "collection"].includes(k.type),
        );
        return (
          <React.Fragment key={r.id}>
            <div
              className={"tree " + (place === r.id ? "active" : "")}
              style={{ paddingLeft: depth * 13 }}
            >
              {kids ? (
                <Button
                  icon={ChevronRight}
                  className={closed[r.id] ? "" : "down"}
                  label={tr("Alternar {title}", { title: r.title })}
                  onClick={() => collapse({ ...closed, [r.id]: !closed[r.id] })}
                />
              ) : (
                <span style={{ width: 24 }} />
              )}
              <button onClick={() => pick(r.id)}>
                {r.color ? (
                  <i style={{ background: r.color }} />
                ) : r.type === "collection" ? (
                  <Table2 />
                ) : (
                  <Folder />
                )}
                {r.title}
              </button>
            </div>
            {!closed[r.id] && tree(r.id, depth + 1)}
          </React.Fragment>
        );
      });
  }
  const ctx = {
    edit,
    by,
    ancestors,
    of,
    save,
    work,
    add,
    items,
    events: events.data || [],
    send,
    open,
    projects,
    root,
    rows,
    live,
    modal,
    close,
    config,
    cfg,
    pick,
    busy,
    tabTo,
    showOnMap: (id) => {
      setMapFocus(id);
      pick("Mapa");
    },
    show,
    day: today(),
  };
  const commands: Command[] = [
    { id: "capture", label: tr("Capturar"), group: tr("Ações"), keys: "C", icon: Plus, run: capture },
    ...(projects.length
      ? [{ id: "task", label: tr("Nova ficha"), group: tr("Ações"), icon: Plus, run: () => newTask() }]
      : []),
    { id: "space", label: tr("Novo Space"), group: tr("Ações"), icon: Plus, run: () => add("space") },
    ...(root && root.type !== "collection" && root.type !== "task"
      ? [
          { id: "project", label: tr("Novo projeto em {name}", { name: root.title }), group: tr("Ações"), icon: Folder, run: () => add("project") },
          { id: "collection", label: tr("Nova coleção em {name}", { name: root.title }), group: tr("Ações"), icon: Table2, run: () => add("collection") },
        ]
      : []),
    ...(root?.type === "collection"
      ? [{ id: "import", label: tr("Importar CSV em {name}", { name: root.title }), group: tr("Ações"), icon: Upload, run: () => show({ type: "import" }) }]
      : []),
    {
      id: "theme",
      label: tr("Alternar tema ({theme})", { theme: tr(themeName[theme]) }),
      group: tr("Ações"),
      icon: SunMoon,
      run: () => cycleTheme(),
    },
    { id: "keys", label: tr("Atalhos de teclado"), group: tr("Ações"), keys: "?", icon: Keyboard, run: () => show({ type: "shortcuts" }) },
    ...languages
      .filter((l) => l.code !== lang)
      .map((l) => ({ id: "lang-" + l.code, label: l.name, hint: tr("Idioma"), group: tr("Idioma"), icon: Languages, run: () => setLang(l.code) })),
    ...Object.entries(screens).map(([name, icon]) => ({
      id: "go-" + name,
      label: tr(name),
      group: tr("Ir para"),
      icon,
      run: () => pick(name),
    })),
    ...projects.map((p) => ({
      id: p.id,
      label: p.title,
      hint: ancestors(p).slice(0, -1).map((a) => a.title).join(" / ") || "Space",
      group: tr("Projetos"),
      icon: p.type === "space" ? Layers : Folder,
      run: () => pick(p.id),
    })),
    ...of("collection").map((c) => ({
      id: c.id,
      label: c.title,
      hint: tr("Coleção em {name}", { name: by(c.parent)?.title }),
      group: tr("Projetos"),
      icon: Table2,
      run: () => pick(c.id),
    })),
    ...[...open, ...tasks.filter((t) => !isOpen(t))].map((t) => ({
      id: t.id,
      label: t.title,
      hint: [tr(t.status), by(t.parent)?.title, t.next].filter(Boolean).join(" · "),
      group: tr("Fichas"),
      run: () => edit(t),
    })),
  ];
  function cycleTheme() {
    const next = { auto: "light", light: "dark", dark: "auto" }[theme] as Theme;
    applyTheme(next);
    setTheme(next);
  }
  const ThemeIcon = { auto: SunMoon, light: Sun, dark: Moon }[theme];
  const quick = (
    <button className="primary" onClick={capture}>
      <Plus aria-hidden="true" />
      {projects.length ? tr("Capturar") : tr("Criar Space")}
      <kbd>C</kbd>
    </button>
  );
  const nav = (names) =>
    names.map((name) => {
      const I = screens[name];
      return (
        <button
          key={name}
          className={place === name ? "active" : ""}
          onClick={() => pick(name)}
        >
          <I aria-hidden="true" />
          {tr(name)}
          {name === "Sugestões" && pending.length > 0 && (
            <b className="badge" aria-label={tr("{n} pendente|{n} pendentes", { n: pending.length })}>
              {pending.length}
            </b>
          )}
        </button>
      );
    });
  const err = error && (
    <p role="alert" className="error">
      {error}
      <Button icon={X} label={tr("Dispensar")} onClick={() => warn("")} />
    </p>
  );
  return (
    <div
      className="app"
      style={{ "--accent": space?.color || "#266450" } as any}
    >
      {drawer && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={drawer ? "shown" : ""}>
        <div className="brand">
          <img src="/star.svg" alt="" width="34" height="34" />
          Sapucahy
        </div>
        {quick}
        <button onClick={() => show({ type: "search" })}>
          <Search aria-hidden="true" />
          {tr("Buscar")}<kbd>⌘ K</kbd>
        </button>
        {nav(Object.keys(screens).filter((k) => !footerScreens.includes(k)))}
        <div className="caption">
          {tr("Spaces")}
          <Button icon={Plus} label={tr("Novo Space")} onClick={() => add("space")} />
        </div>
        <div className="branches">{tree()}</div>
        <footer>
          {nav(footerScreens)}
          <button onClick={() => send("logout", {}, () => location.reload())}>
            <LogOut aria-hidden="true" />
            {tr("Sair")}
          </button>
          <LanguagePicker />
        </footer>
      </aside>
      <main>
        <header>
          <Button
            className="mobile"
            icon={PanelLeft}
            label={tr("Menu")}
            onClick={() => toggle(!drawer)}
          />
          <div className="crumb">
            {trail.length
              ? trail.map((r) => (
                  <button key={r.id} onClick={() => pick(r.id)}>
                    {r.title}
                    <ChevronRight />
                  </button>
                ))
              : tr("Planner de {owner}", { owner: runtime.owner })}
          </div>
          <Button icon={Search} label={tr("Buscar e comandos") + " (⌘ K)"} onClick={() => show({ type: "search" })} />
          <Button icon={Plus} label={tr("Capturar") + " (C)"} onClick={capture} />
          <Button
            icon={ThemeIcon}
            label={tr("Tema: {theme}", { theme: tr(themeName[theme]) })}
            onClick={cycleTheme}
          />
          <Button icon={Keyboard} label={tr("Atalhos de teclado") + " (?)"} className="wide-only" onClick={() => show({ type: "shortcuts" })} />
          <span className="avatar" title={runtime.owner} aria-hidden="true">
            {initials(runtime.owner)}
          </span>
        </header>
        <article>
          {!modal && err}
          {records.error && (
            <p role="alert">{tr("Não foi possível atualizar os dados.")}</p>
          )}
          <div className="heading">
            <div>
              <h1>
                {root?.color && <i className="spaceMark" style={{ background: root.color }} aria-hidden="true" />}
                {root?.title || tr(place)}
              </h1>
              {!root && ["Hoje", "Próximos dias", "Revisão"].includes(place) && (
                <p className="dateline">
                  {date(today(), { weekday: "long", day: "numeric", month: "long" })}
                </p>
              )}
              {root?.private && <p className="dateline">{tr("Privado · fora do alcance dos agentes")}</p>}
            </div>
            {root && (
              <Button
                icon={Settings2}
                label={tr("Personalizar")}
                onClick={() => edit(root)}
              />
            )}
            {!!main && (
              <div className="actions">
                {root && root.type !== "collection" && (
                  <>
                    <button onClick={() => add("project")}>
                      <Plus />
                      {tr("Projeto")}
                    </button>
                    <button onClick={() => add("collection")}>
                      <Plus />
                      {tr("Coleção")}
                    </button>
                  </>
                )}
                <button
                  className="primary"
                  onClick={() => (projects.length ? newTask() : add("space"))}
                >
                  <Plus />
                  {projects.length ? tr("Nova ficha") : tr("Novo Space")}
                </button>
              </div>
            )}
          </div>
          {!projects.length && !records.isPending && (
            <section className="welcome">
              <img src="/star.svg" alt="" width="56" height="56" />
              <h2>{tr("Onde vamos começar?")}</h2>
              <p>
                {tr("Um Space reúne uma área da vida, como Trabalho ou Casa. Dentro dele ficam projetos, fichas e coleções.")}{" "}
                {tr("Depois, pressione C a qualquer momento para capturar uma ideia.")}
              </p>
              {quick}
            </section>
          )}
          {main ? (
            <>
              <nav>
                {modes.map((name) => {
                  let I = icons[name];
                  return (
                    <button
                      key={name}
                      className={name === mode ? "selected" : ""}
                      onClick={() => tabTo(name)}
                    >
                      <I />
                      {tr(name)}
                    </button>
                  );
                })}
              </nav>
              {root?.type !== "collection" && (
                <label className="inline">
                  <input
                    type="checkbox"
                    checked={deep}
                    onChange={(e) => setDeep(e.target.checked)}
                  />
                  {tr("Incluir subprojetos")}
                </label>
              )}
              <Workspace key={place} ctx={ctx} mode={mode} />
            </>
          ) : place === "Histórico" ? (
            <Timeline ctx={ctx} />
          ) : place === "Agentes" ? (
            <Agents ctx={ctx} agents={agents.data || []} />
          ) : place === "Sugestões" ? (
            <Suggestions ctx={ctx} pending={pending} />
          ) : place === "Revisão" ? (
            projects.length > 0 && <Review ctx={ctx} />
          ) : place === "Mapa" ? (
            projects.length > 0 && (
              <React.Suspense fallback={<div className="graph skeleton" aria-busy="true" aria-label={tr("Carregando grafo")} />}>
                <Graph ctx={ctx} scope={of("task")} global focus={mapFocus} />
              </React.Suspense>
            )
          ) : (
            projects.length > 0 && <Daily ctx={ctx} page={place} />
          )}
        </article>
      </main>
      {modal && (
        <Dialog
          key={modal.id || modal.type}
          close={close}
          side={modal.type === "task"}
          wide={modal.type === "import"}
        >
          {err}
          {modal.type === "prediction" ? (
            <>
              <h2>{modal.title}</h2>
              <p>
                {tr("Ocorrência prevista para {date}. Crie uma ficha independente para trabalhar nesta data ou edite a série para ajustar as próximas previsões.", { date: date(modal.due, { dateStyle: "long" }) })}
              </p>
              <div className="actions">
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() =>
                    send(
                      "occurrences/materialize",
                      {
                        series: modal.series,
                        version: modal.version,
                        due: modal.due,
                      },
                      (item) => edit(item),
                    )
                  }
                >
                  {tr("Criar ficha desta data")}
                </button>
                <button onClick={() => edit(by(modal.series))}>
                  {tr("Editar série")}
                </button>
              </div>
            </>
          ) : modal.type === "search" ? (
            <Palette commands={commands} close={close} />
          ) : modal.type === "shortcuts" ? (
            <ShortcutHelp />
          ) : modal.type === "import" ? (
            <Importer ctx={ctx} collection={root} />
          ) : modal.type === "capture" ? (
            <CaptureBox ctx={ctx} parent={modal.parent} />
          ) : (
            <Editor ctx={ctx} />
          )}
        </Dialog>
      )}
    </div>
  );
}
function List({
  ctx,
  items,
  empty = tr("Nenhuma ficha aqui."),
  detail = "next",
}: any) {
  return items.length ? (
    items.map((r) => (
      <div className="line" key={r.id} data-row={r.id}>
        <Button
          className={"star" + (r.priority === today() ? " gold" : "")}
          icon={Star}
          label={r.priority === today() ? tr("Remover das prioridades de hoje") : tr("Marcar como prioridade de hoje")}
          aria-pressed={r.priority === today()}
          onClick={() =>
            ctx.save(r, { priority: r.priority === today() ? "" : today() })
          }
        />
        <button className="grow" data-focus onClick={() => ctx.edit(r)}>
          <i className={"dot st-" + statusKeyOf(r.status)} title={tr(r.status)} aria-hidden="true" />
          <span>
            {r.title}
            <small>{r[detail] || ctx.by(r.parent)?.title}</small>
          </span>
        </button>
        <InlineChecks task={r} ctx={ctx} />
        <small className="who-text">{r.owner}</small>
        <span className={"due " + (r.due < today() && r.due ? "late" : "")}>
          {date(r.due)}
        </span>
      </div>
    ))
  ) : (
    empty && <Empty title={empty} />
  );
}
function Predicted({ ctx, rows, day }) {
  return rows
    .filter((p) => p.due === day)
    .map((p) => (
      <button
        key={p.series}
        className="forecast"
        onClick={() => ctx.edit({ ...p, type: "prediction" })}
      >
        <span>{tr("Prevista")}</span>
        {p.title}
      </button>
    ));
}
function Daily({ ctx, page }) {
  const { open, by, work, edit, of, add } = ctx;
  const day = today();
  const forecasts =
    useData(
      "occurrences?from=" + day + "&to=" + plus(day, 7),
      ["Hoje", "Próximos dias"].includes(page),
    ).data || [];
  const priority = open.filter((r) => r.priority === day);
  if (page === "Entrada")
    return (
      <>
        <button className="primary" onClick={() => add("capture")}>
          <Plus />
          {tr("Capturar ideia")}
        </button>
        <List
          ctx={ctx}
          items={open.filter((x) => x.inbox)}
          empty={tr("Entrada em dia. Pressione C para capturar uma ideia.")}
        />
      </>
    );
  if (page === "Na mão de quem?" && !open.length)
    return <Empty title={tr("Nenhuma ficha aberta.")} />;
  if (page === "Na mão de quem?")
    return [...new Set(open.map((r) => r.owner || tr("Sem responsável")))].map(
      (person: string) => (
        <section key={person}>
          <h2>{person}</h2>
          {open
            .filter((r) => (r.owner || tr("Sem responsável")) === person)
            .sort(byDue)
            .map((r) => (
              <div key={r.id} className="line" data-row={r.id}>
                <button className="grow" data-focus onClick={() => edit(r)}>
                  <i className={"dot st-" + statusKeyOf(r.status)} aria-hidden="true" />
                  <span>
                    {r.title}
                    <small>
                      {tr(r.status)} · {tr("atualizada {when}", { when: when(r.updated) })}
                      {r.follow && " · " + tr("cobrar {date}", { date: date(r.follow) })}
                    </small>
                  </span>
                </button>
                {r.follow && r.follow <= today() && <span className="due late">{tr("cobrar")}</span>}
              </div>
            ))}
        </section>
      ),
    );
  const agenda = (d) =>
    work
      .filter((b) => local(new Date(b.start)).startsWith(d))
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((b) => (
        <button key={b.id} className="line slot" onClick={() => edit(b)}>
          <time>
            {local(new Date(b.start)).slice(11)} –{" "}
            {local(new Date(b.end)).slice(11)}
          </time>
          {by(b.parent).title}
        </button>
      ));
  if (page === "Próximos dias")
    return Array.from({ length: 7 }, (_, i) => plus(day, i + 1)).map((d) => (
      <section key={d}>
        <h2>{date(d, { weekday: "short", day: "numeric", month: "long" })}</h2>
        {agenda(d)}
        <Predicted ctx={ctx} rows={forecasts} day={d} />
        <List
          ctx={ctx}
          items={open.filter((r) => r.due === d || r.follow === d).sort(byDue)}
          empty={
            forecasts.some((f) => f.due === d)
              ? ""
              : tr("Sem entregas ou cobranças.")
          }
        />
      </section>
    ));
  return (
    <div className="daily">
      <section>
        <div className="sectionTitle">
          <h2>{tr("Prioridades")}</h2>
          <small>{tr("{done} de {total}", { done: priority.length, total: 3 })}</small>
        </div>
        {priority.map((r, i) => (
          <button key={r.id} className="priority" onClick={() => edit(r)}>
            <em>0{i + 1}</em>
            <span>
              {r.title}
              <small>
                {by(r.parent).title} · {r.next || tr(r.status)}
              </small>
            </span>
            <ArrowRight />
          </button>
        ))}
        {priority.length < 3 && (
          <select
            aria-label={tr("Adicionar prioridade")}
            value=""
            onChange={(e) => {
              if (e.target.value)
                ctx.save(by(e.target.value), { priority: day });
            }}
          >
            <option value="">＋ {tr("Escolher prioridade")}</option>
            {options(open.filter((r) => !priority.includes(r)))}
          </select>
        )}
        <h2>{tr("Entregas até hoje")}</h2>
        <Predicted ctx={ctx} rows={forecasts} day={day} />
        <List
          ctx={ctx}
          items={open
            .filter((r) => r.due && r.due <= day)
            .sort((a, b) => a.due.localeCompare(b.due))}
          empty={tr("Nenhuma entrega pendente.")}
        />
        <h2>{tr("Retomar")}</h2>
        <List
          ctx={ctx}
          items={[...open]
            .sort((a, b) => b.updated.localeCompare(a.updated))
            .slice(0, 6)
            .sort(byDue)}
        />
      </section>
      <section className="agenda">
        <div className="sectionTitle">
          <h2>{tr("Agenda")}</h2>
          <Button
            icon={Plus}
            label={tr("Agendar trabalho")}
            onClick={() =>
              open.length
                ? add("block", {
                    parent: open.reduce((a, b) => (b.updated > a.updated ? b : a)).id,
                  })
                : add("capture")
            }
          />
        </div>
        {agenda(day).length ? (
          agenda(day)
        ) : (
          <Empty title={tr("Seu dia está livre.")}>{tr("Agende um bloco para proteger tempo de trabalho.")}</Empty>
        )}
        <h2>{tr("Cobrar retorno")}</h2>
        <List
          ctx={ctx}
          items={open
            .filter((r) => r.follow && r.follow <= day)
            .sort((a, b) => a.follow.localeCompare(b.follow) || byDue(a, b))}
          empty={tr("Nenhuma cobrança para hoje.")}
        />
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={qc}>
    <App />
  </QueryClientProvider>,
);
function progress(items) {
  return tr("{done} de {total}", { done: items.filter((i) => i.done).length, total: items.length });
}
function InlineChecks({ task, ctx }) {
  const [pending, setPending] = state(null);
  const items = task.checklist;
  if (!items?.length) return null;
  return (
    <details className="inlineChecks">
      <summary
        aria-label={tr("Checklist") + " · " + progress(items) + ", " + task.title}
      >
        {tr("Checklist")} · {progress(items)}
      </summary>
      {items.map((item, index) => (
        <label className="inline" key={index}>
          <input
            type="checkbox"
            checked={pending?.index === index ? pending.done : item.done}
            disabled={ctx.busy}
            onChange={async (e) => {
              const done = e.target.checked;
              setPending({ index, done });
              try {
                await ctx.save(task, {
                  checklist: items.map((a, i) =>
                    i === index ? { ...a, done } : a,
                  ),
                });
              } finally {
                setPending(null);
              }
            }}
          />
          <span>{item.text}</span>
        </label>
      ))}
    </details>
  );
}
function ChecklistEditor({ items, change }) {
  const [draft, setDraft] = state("");
  const input = useRef<HTMLInputElement>(null);
  const addItem = () => {
    if (!draft.trim()) return;
    change([...items, { text: draft.trim(), done: false }]);
    setDraft("");
    input.current?.focus();
  };
  const patch = (index, data) =>
    change(items.map((t, i) => (i === index ? { ...t, ...data } : t)));
  return (
    <div className="checkEditor">
      <div className="sectionTitle">
        <strong>{tr("Checklist")}</strong>
        {!!items.length && <small aria-live="polite">{progress(items)}</small>}
      </div>
      {items.map((item, i) => (
        <div key={i} className="checkRow">
          <input
            type="checkbox"
            aria-label={tr("Marcar {item}", { item: item.text })}
            checked={item.done}
            onChange={(e) => patch(i, { done: e.target.checked })}
          />
          <input
            type="text"
            maxLength={500}
            required
            value={item.text}
            aria-label={tr("Item {n}", { n: i + 1 })}
            onChange={(e) => patch(i, { text: e.target.value })}
          />
          <Button
            icon={X}
            label={tr("Remover item {n}", { n: i + 1 })}
            onClick={() => change(items.filter((_, n) => n !== i))}
          />
        </div>
      ))}
      {items.length < 200 && (
        <div className="checkRow">
          <input
            ref={input}
            name="newCheck"
            maxLength={500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={tr("Adicionar item")}
            aria-label={tr("Novo item da checklist")}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                addItem();
              }
            }}
          />
          <Button
            icon={Plus}
            label={tr("Adicionar item à checklist")}
            onClick={addItem}
            disabled={!draft.trim()}
          />
        </div>
      )}
      {items.length > 0 && (
        <small>{tr("Salvar as marcações mantém o status da ficha.")}</small>
      )}
    </div>
  );
}
function Editor({ ctx }) {
  const {
    modal: r,
    by,
    projects,
    of,
    ancestors,
    edit,
    save,
    send,
    close,
    busy,
  } = ctx;
  const { type, id } = r;
  const [x, set] = state<any>({
    template: "Software",
    color: "#276958",
    fields: [],
    ...r,
  });
  const update = (k, v) => set({ ...x, [k]: v });
  const col = by(x.collection);
  const put = (key, title, kind = "text", required = false) => (
    <label>
      {title}
      {kind === "area" ? (
        <textarea
          value={x[key] || ""}
          onChange={(e) => update(key, e.target.value)}
        />
      ) : (
        <input
          autoFocus={key === "title"}
          required={required}
          type={kind}
          value={x[key] || ""}
          onChange={(e) => update(key, e.target.value)}
        />
      )}
    </label>
  );
  const select = (key, label, items, optional = false) => (
    <label>
      {label}
      <select
        required={!optional}
        value={x[key] || ""}
        onChange={(e) => {
          if (key === "collection" && e.target.value !== x.collection)
            set({ ...x, collection: e.target.value, extra: {} });
          else update(key, e.target.value);
        }}
      >
        <option value="">{tr("Escolher…")}</option>
        {options(items)}
      </select>
    </label>
  );
  const check = (key, title) => (
    <label className="inline">
      <input
        type="checkbox"
        checked={!!x[key]}
        onChange={(e) => update(key, e.target.checked)}
      />
      {title}
    </label>
  );
  const blocks = x.blocks || templates[x.template];
  const task = type === "task",
    capture = type === "capture";
  const submit = (e) => {
    e.preventDefault();
    if (capture)
      return send("changes", {
        type: "task",
        data: {
          title: x.title,
          parent: x.parent,
          status: status[0],
          inbox: true,
        },
      });
    const { id, updated, version, type, template, color, fields, ...data } = x;
    if (["project", "space"].includes(type)) data.template = template;
    if (type === "space") {
      delete data.parent;
      data.color = color;
    }
    if (type === "collection") data.fields = fields;
    if (type === "block")
      for (let key of ["start", "end"])
        data[key] = data[key].endsWith("Z") ? data[key] : zoned(data[key].slice(0, 16));
    const draft = task
      ? e.currentTarget.elements.namedItem("newCheck")?.value.trim()
      : "";
    if (draft)
      data.checklist = [
        ...(data.checklist || []),
        { text: draft, done: false },
      ];
    if (task && !data.collection) delete data.collection;
    if (task && id && r.collection && !x.collection) data.extra = {};
    return save(r, data);
  };
  return (
    <>
      <h2>{tr(headings[type]?.[id ? 1 : 0] ?? "Editar")}</h2>
      <form onSubmit={submit}>
        {!["block", "link"].includes(type) &&
          put("title", tr("Título"), "text", true)}
        {["task", "capture", "collection", "project"].includes(type) &&
          select(
            "parent",
            tr("Local"),
            projects
              .filter(
                (p) =>
                  !ancestors(p).includes(by(id)) &&
                  (!id ||
                    type !== "project" ||
                    ancestors(p)[0] === ancestors(r)[0]),
              )
              .map((p) => ({
                ...p,
                title: ancestors(p)
                  .map((a) => a.title)
                  .join(" / "),
              })),
          )}
        {["space", "project"].includes(type) && (
          <>
            {type === "space" && put("color", tr("Cor do Space"), "color")}
            <Notes label={tr("Resumo")} value={x.summary || ""} onChange={(v) => update("summary", v)} />
            {check("private", tr("Privado · bloquear todos os agentes"))}
            <label>
              {tr("Modelo")}
              <select
                value={x.template}
                onChange={(e) =>
                  set({
                    ...x,
                    template: e.target.value,
                    blocks: templates[e.target.value],
                  })
                }
              >
                {options(labelled(Object.keys(templates)))}
              </select>
            </label>
            <strong>{tr("Ordem dos blocos")}</strong>
            {blocks.map((name, i) => (
              <div className="line" key={name}>
                {tr(name)}
                {[i - 1, i + 1].map((j, n) => (
                  <Button
                    key={j}
                    icon={n ? ArrowDown : ArrowUp}
                    label={n ? tr("Descer") : tr("Subir")}
                    disabled={!blocks[j]}
                    onClick={() => {
                      let b = blocks.slice();
                      [b[i], b[j]] = [b[j], b[i]];
                      update("blocks", b);
                    }}
                  />
                ))}
              </div>
            ))}
          </>
        )}
        {type === "collection" && (
          <>
            <h3>{tr("Campos personalizados")}</h3>
            {x.fields.map((f, i) => {
              const change = (key, value) =>
                update(
                  "fields",
                  x.fields.map((a, j) =>
                    j === i ? { ...f, [key]: value } : a,
                  ),
                );
              return (
                <section key={i}>
                  <div className="actions">
                    <input
                      required
                      placeholder={tr("Nome do campo")}
                      aria-label={tr("Nome do campo")}
                      value={f.name}
                      onChange={(e) => change("name", e.target.value)}
                    />
                    <select
                      aria-label={tr("Tipo")}
                      value={f.type}
                      onChange={(e) => change("type", e.target.value)}
                    >
                      {options(labelled(["texto", "número", "data", "seleção", "checkbox", "URL"]))}
                    </select>
                    <Button
                      label={tr("Remover")}
                      icon={X}
                      onClick={() =>
                        update(
                          "fields",
                          x.fields.filter((a) => a !== f),
                        )
                      }
                    />
                  </div>
                  {f.type === "seleção" && (
                    <input
                      required
                      placeholder={tr("Opções separadas por vírgula")}
                      value={f.options?.join(",") || ""}
                      onChange={(e) =>
                        change("options", e.target.value.split(","))
                      }
                    />
                  )}
                </section>
              );
            })}
            <button
              type="button"
              onClick={() =>
                update("fields", [...x.fields, { name: "", type: "texto" }])
              }
            >
              <Plus />
              {tr("Campo")}
            </button>
          </>
        )}
        {task && (
          <>
            {select(
              "collection",
              tr("Coleção"),
              of("collection").filter((c) =>
                ancestors(by(x.parent)).includes(by(c.parent)),
              ),
              !r.collection,
            )}
            <div className="pair">
              <div className="field">
                <span id="status-label">{tr("Status")}</span>
                <StatusMenu
                  value={x.status}
                  label={tr("Status")}
                  onChange={(v) => update("status", v)}
                />
              </div>
              {put("owner", tr("Responsável"))}
              {put("due", tr("Prazo"), "date", !!x.repeat)}
              {put("follow", tr("Cobrar em"), "date")}
            </div>
            <label>
              {tr("Repetição")}
              <select
                aria-label={tr("Repetição")}
                value={x.repeat?.mode || ""}
                onChange={(e) =>
                  update(
                    "repeat",
                    e.target.value
                      ? {
                          frequency: "weekly",
                          interval: 1,
                          ...x.repeat,
                          mode: e.target.value,
                        }
                      : null,
                  )
                }
              >
                <option value="">{tr("Não repetir")}</option>
                <option value="completion">{tr("Ao concluir")}</option>
                <option value="calendar">{tr("No calendário")}</option>
              </select>
            </label>
            {x.repeat && (
              <div className="repeatOptions">
                <div className="pair">
                  <label>
                    {tr("A cada")}
                    <input
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={x.repeat.interval ?? ""}
                      onChange={(e) =>
                        update("repeat", {
                          ...x.repeat,
                          interval: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                    />
                  </label>
                  <label>
                    {tr("Unidade")}
                    <select
                      aria-label={tr("Unidade")}
                      value={x.repeat.frequency}
                      onChange={(e) =>
                        update("repeat", {
                          ...x.repeat,
                          frequency: e.target.value,
                          anchor: undefined,
                        })
                      }
                    >
                      <option value="daily">{tr("Dia(s)")}</option>
                      <option value="weekly">{tr("Semana(s)")}</option>
                      <option value="monthly">{tr("Mês(es)")}</option>
                      <option value="yearly">{tr("Ano(s)")}</option>
                    </select>
                  </label>
                </div>
                <label>
                  {tr("Repetir até (opcional)")}
                  <input
                    type="date"
                    min={x.due || undefined}
                    value={x.repeat.until || ""}
                    onChange={(e) =>
                      update("repeat", { ...x.repeat, until: e.target.value })
                    }
                  />
                </label>
                <small>
                  {!x.due
                    ? tr("Escolha um prazo para iniciar a repetição.")
                    : x.repeat.mode === "completion"
                      ? tr("Quando você concluir esta ficha, a próxima será criada com base no prazo atual.")
                      : tr("O calendário mostra as próximas datas mesmo com esta ficha aberta. Cada previsão vira uma ficha no dia marcado.")}
                </small>
              </div>
            )}
            {put("next", tr("Próxima ação"))}
            <ChecklistEditor
              items={x.checklist || []}
              change={(v) => update("checklist", v)}
            />
            <Notes value={x.notes || ""} onChange={(v) => update("notes", v)} />
            {check("inbox", tr("Manter na Entrada"))}
            {col?.fields.map((f) => {
              const setValue = (v) => {
                let extra = { ...x.extra, [f.name]: v };
                if (v === "") delete extra[f.name];
                update("extra", extra);
              };
              const val = x.extra?.[f.name] ?? "";
              return (
                <label key={f.name}>
                  {f.name}
                  {f.type === "seleção" ? (
                    <select
                      value={val}
                      onChange={(e) => setValue(e.target.value)}
                    >
                      <option value="">—</option>
                      {options(f.options)}
                    </select>
                  ) : (
                    <input
                      type={
                        {
                          data: "date",
                          número: "number",
                          checkbox: "checkbox",
                          URL: "url",
                        }[f.type] || "text"
                      }
                      step="any"
                      value={val}
                      checked={!!val}
                      onChange={(e) =>
                        setValue(
                          f.type === "checkbox"
                            ? e.target.checked
                            : f.type === "número" && e.target.value
                              ? Number(e.target.value)
                              : e.target.value,
                        )
                      }
                    />
                  )}
                </label>
              );
            })}
          </>
        )}
        {type === "block" && (
          <>
            {select("parent", tr("Ficha"), of("task"))}
            {["start", "end"].map((k, i) => (
              <label key={k}>
                {i ? tr("Fim") : tr("Início")}
                <input
                  type="datetime-local"
                  required
                  value={
                    x[k]?.endsWith("Z") ? local(new Date(x[k])) : x[k] || ""
                  }
                  onChange={(e) => update(k, e.target.value)}
                />
              </label>
            ))}
          </>
        )}
        {type === "link" && (
          <>
            {select("relation", tr("Relação"), labelled(["depende de", "gera", "substitui"]))}
            {select(
              "target",
              tr("Outra ficha"),
              of("task").filter((t) => t.id !== x.parent),
            )}
          </>
        )}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {capture ? tr("Capturar") : tr("Salvar")}
          </button>
          {id && ["task", "link", "block"].includes(type) && (
            <button type="button" onClick={() => save(r, { archived: true })}>
              {tr("Arquivar")}
            </button>
          )}
        </div>
      </form>
      {task && id && (
        <>
          <h3>{tr("Agenda")}</h3>
          <div className="actions">
            <button onClick={() => edit({ type: "block", parent: id })}>
              <Clock3 />
              {tr("Agendar")}
            </button>
          </div>
          {of("block")
            .filter((b) => b.parent === id)
            .map((b) => (
              <button key={b.id} className="line" onClick={() => edit(b)}>
                {when(b.start)} — {when(b.end)}
              </button>
            ))}
          <Dependencies ctx={ctx} id={id} onMap={ctx.showOnMap} />
          <h3>{tr("Avanços")}</h3>
          <Updates ctx={ctx} parent={id} />
          <h3>{tr("Histórico")}</h3>
          <Timeline ctx={ctx} item={id} />
        </>
      )}
    </>
  );
}
function Notes({ value, onChange, label = tr("Notas") }) {
  const [preview, setPreview] = state(false);
  return (
    <div className="field notes">
      <div className="sectionTitle">
        <span>{label}</span>
        <button type="button" className="ghostBtn" aria-pressed={preview} onClick={() => setPreview(!preview)}>
          {preview ? <PencilLine aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {preview ? tr("Editar") : tr("Visualizar")}
        </button>
      </div>
      {preview ? (
        value.trim() ? <Markdown text={value} /> : <p className="hint">{tr("Nada escrito ainda.")}</p>
      ) : (
        <textarea aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={tr("Aceita Markdown: **negrito**, listas, [links](https://…)")} />
      )}
    </div>
  );
}
function Workspace({ ctx, mode }) {
  const { root, items, by, edit, of, config, cfg, tabTo, save, add } = ctx;
  const cols = {
    ...fixed,
    ...Object.fromEntries(
      (root?.fields || []).map((f) => ["extra." + f.name, f.name]),
    ),
  };
  const val = (r, k) => (k.startsWith("extra.") ? r.extra?.[k.slice(6)] : r[k]);
  const filter = items
    .filter(
      (r) =>
        (!cfg.status || cfg.status === r.status) &&
        [
          r.title,
          r.owner,
          r.next,
          r.notes,
          ...(r.checklist || []).map((i) => i.text),
          ...Object.values(r.extra || {}),
        ]
          .join(" ")
          .toLowerCase()
          .includes(cfg.filter.toLowerCase()),
    )
    .sort(
      (a, b) =>
        String(val(a, cfg.sort) ?? "").localeCompare(
          String(val(b, cfg.sort) ?? ""),
          collation,
          { numeric: true },
        ) * (cfg.desc ? -1 : 1),
    );
  const groups = Object.groupBy(filter, (r) =>
    cfg.group ? String(val(r, cfg.group) || tr("Sem valor")) : "",
  );
  const change = (k, v) => config({ ...cfg, [k]: v });
  const statuses = [...new Set([...status, ...items.map((r) => r.status)])];
  const choose = (k, title, opts) => (
    <label>
      {title}
      <select value={cfg[k]} onChange={(e) => change(k, e.target.value)}>
        {Object.entries(opts).map(([v, l]: any) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  if (mode === "Resumo")
    return (
      <div className="overview">
        <div>
          {root.summary ? (
            <Markdown className="summary" text={root.summary} />
          ) : (
            <p className="summary hint">
              {tj("Use {action} para escrever onde você parou, o objetivo e o que está combinado.", { action: <strong>{tr("Personalizar")}</strong> })}
            </p>
          )}
          <h2>{tr("Próximos passos")}</h2>
          <List ctx={ctx} items={items.filter((r) => isOpen(r)).sort(byDue).slice(0, 5)} empty={tr("Nenhuma ficha aberta.")} />
          <h2>{tr("Atividade recente")}</h2>
          <Timeline ctx={ctx} limit={5} />
          {root.type === "space" && (
            <a className="download" download="space.json" href={"/api/v1/export/" + root.id}>
              <Download aria-hidden="true" />
              {tr("Exportar Space em JSON")}
            </a>
          )}
        </div>
        {root.type === "project" && (
          <aside className="side-col">
            <h2>{tr("Avanços do projeto")}</h2>
            <Updates ctx={ctx} parent={root.id} limit={6} />
          </aside>
        )}
      </div>
    );
  if (mode === "Próximos passos")
    return <List ctx={ctx} items={items.filter((r) => isOpen(r)).sort(byDue)} />;
  if (mode === "Histórico") return <Timeline ctx={ctx} />;
  if (mode === "Grafo")
    return (
      <React.Suspense fallback={<div className="graph skeleton" aria-busy="true" aria-label={tr("Carregando grafo")} />}>
        <Graph ctx={ctx} scope={items} />
      </React.Suspense>
    );
  return (
    <>
      <div className="tools">
        <input
          placeholder={tr("Filtrar fichas")}
          aria-label={tr("Filtrar fichas")}
          value={cfg.filter}
          onChange={(e) => change("filter", e.target.value)}
        />
        <select
          aria-label={tr("Filtrar por status")}
          value={cfg.status}
          onChange={(e) => change("status", e.target.value)}
        >
          <option value="">{tr("Todos os status")}</option>
          {options(labelled(statuses))}
        </select>
        <details>
          <summary>{tr("Opções da visão")}</summary>
          <section className="popover">
            {choose("sort", tr("Ordenar"), cols)}
            {choose("group", tr("Agrupar"), { "": tr("Nenhum"), ...cols })}

            <label className="inline">
              <input
                type="checkbox"
                checked={cfg.desc}
                onChange={() => change("desc", !cfg.desc)}
              />
              {tr("Decrescente")}
            </label>
            {Object.keys(cols).map((k) => (
              <label key={k} className="inline">
                <input
                  type="checkbox"
                  checked={cfg.columns.includes(k)}
                  disabled={k === "title"}
                  onChange={() =>
                    change(
                      "columns",
                      cfg.columns.includes(k)
                        ? cfg.columns.filter((c) => c !== k)
                        : [...cfg.columns, k],
                    )
                  }
                />
                {cols[k]}
              </label>
            ))}
          </section>
        </details>
        {root?.type === "collection" && (
          <>
            <button
              onClick={() => {
                const title = prompt(tr("Nome da visualização"));
                if (title)
                  save(
                    { type: "view" },
                    { ...cfg, mode, title, parent: root.id },
                  );
              }}
            >
              {tr("Salvar visão")}
            </button>
            <a className="download" href={"/api/v1/export/" + root.id} download="colecao.csv">
              <Download aria-hidden="true" />
              {tr("Exportar CSV")}
            </a>
            <button onClick={() => ctx.show({ type: "import" })}>
              <Upload aria-hidden="true" />
              {tr("Importar CSV")}
            </button>
            {of("view")
              .filter((v) => v.parent === root.id)
              .map(({ id, title, version, parent, type, updated, ...rest }) => (
                <button
                  key={id}
                  onClick={() => {
                    config(rest);
                    tabTo(rest.mode);
                  }}
                >
                  {title}
                </button>
              ))}
          </>
        )}
      </div>
      {mode === "Quadro" ? (
        <Board ctx={ctx} items={filter} statuses={statuses} InlineChecks={InlineChecks} />
      ) : mode === "Calendário" ? (
        <Calendar ctx={ctx} items={filter} />
      ) : filter.length ? (
        Object.entries(groups).map(([name, data]) => (
          <section key={name}>
            {name && <h3>{cfg.group === "status" ? tr(name) : name}</h3>}
            <Grid {...{ data, cols, val, ctx }} />
          </section>
        ))
      ) : (
        <p className="empty">{tr("Nenhuma ficha nesta visão.")}</p>
      )}
    </>
  );
}
function Grid({ data, cols, val, ctx }) {
  const columns = ctx.cfg.columns
    .filter((k) => cols[k])
    .map((k) => ({ id: k, accessorFn: (r) => val(r, k) }));
  const table = useReactTable({
    getRowId: (r: any) => r.id,
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
  });
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.id}>{cols[c.id]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} data-row={row.id}>
              {row.getVisibleCells().map((c) => {
                const k = c.column.id,
                  v: any = c.getValue();
                return (
                  <td key={c.id}>
                    {k === "status" ? (
                      <StatusMenu
                        compact
                        value={v}
                        disabled={ctx.busy}
                        label={tr("Status de {title}", { title: row.original.title })}
                        onChange={(status) =>
                          ctx.save(row.original, { status })
                        }
                      />
                    ) : (
                      <>
                        <button
                          {...(k === "title" && { "data-focus": true })}
                          onClick={() => ctx.edit(row.original)}
                        >
                          {k === "updated"
                            ? when(v)
                            : ["due", "follow"].includes(k)
                              ? date(v)
                              : typeof v === "boolean"
                                ? v
                                  ? tr("Sim")
                                  : tr("Não")
                                : v || v === 0
                                  ? String(v)
                                  : "—"}
                        </button>
                        {k === "title" && (
                          <InlineChecks ctx={ctx} task={row.original} />
                        )}
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Calendar({ ctx, items }) {
  const [day, set] = state(today());
  const start = plus(day, -((new Date(day).getUTCDay() + 6) % 7));
  const predictions = useData(
    "occurrences?from=" + start + "&to=" + plus(start, 6),
  );
  const forecasts = (predictions.data || []).filter((p) =>
    items.some((t) => t.id === p.series),
  );
  return (
    <>
      <div className="actions">
        <button onClick={() => set(plus(day, -7))}>← {tr("Anterior")}</button>
        <input
          aria-label={tr("Ir para data")}
          type="date"
          value={day}
          onChange={(e) => e.target.value && set(e.target.value)}
        />
        <button onClick={() => set(plus(day, 7))}>{tr("Próxima")} →</button>
      </div>
      {predictions.error && (
        <p role="alert">{tr("Não foi possível carregar as recorrências.")}</p>
      )}
      {Array.from({ length: 7 }, (_, i) => plus(start, i)).map((d) => (
        <div key={d} className="calendar">
          <strong>
            {date(d, { weekday: "short", day: "numeric", month: "short" })}
          </strong>
          <div>
            {items
              .filter((r) => r.due === d)
              .map((r) => (
                <button key={r.id} onClick={() => ctx.edit(r)}>
                  {r.repeat ? tr("Recorrente") : tr("Entrega")} · {r.title}
                </button>
              ))}
            <Predicted ctx={ctx} rows={forecasts} day={d} />
            {ctx.work
              .filter(
                (b) =>
                  items.includes(ctx.by(b.parent)) &&
                  local(new Date(b.start)).startsWith(d),
              )
              .map((b) => (
                <button className="slot" key={b.id} onClick={() => ctx.edit(b)}>
                  {local(new Date(b.start)).slice(11)} ·{" "}
                  {ctx.by(b.parent).title}
                </button>
              ))}
          </div>
          <Button
            icon={Plus}
            label={tr("Agendar bloco")}
            disabled={!items.length}
            onClick={() =>
              ctx.add("block", {
                parent: items[0].id,
                start: d + "T09:00",
                end: d + "T10:00",
              })
            }
          />
        </div>
      ))}
    </>
  );
}
function Timeline({ ctx, item = "", limit = Infinity }: any) {
  const [f, set] = state<any>({});
  const filters = { client: tr("Cliente"), name: tr("Agente"), model: tr("Modelo") };
  const lines = ctx.events
    .filter(
      (e) =>
        (!item || e.item === item) &&
        (!ctx.root || e.refs?.includes(ctx.root.id)) &&
        (!f.project || e.refs?.includes(f.project)) &&
        Object.keys(filters).every(
          (k) =>
            !f[k] ||
            [e.actor, e.approval?.suggested].some((a) => a?.[k] === f[k]),
        ) &&
        (!f.from || local(new Date(e.time)).slice(0, 10) >= f.from) &&
        (!f.to || local(new Date(e.time)).slice(0, 10) <= f.to),
    )
    .slice(0, limit);
  const props = (k) => ({
    value: f[k] || "",
    onChange: (e) => set({ ...f, [k]: e.target.value }),
  });
  return (
    <>
      {!item && limit === Infinity && (
        <div className="tools">
          {Object.entries(filters).map(([k, v]) => (
            <select key={k} aria-label={v} {...props(k)}>
              <option value="">{v}</option>
              {options([
                ...new Set(ctx.events.map((e) => e.actor[k]).filter(Boolean)),
              ])}
            </select>
          ))}
          <select aria-label={tr("Projeto")} {...props("project")}>
            <option value="">{tr("Projeto")}</option>
            {options(ctx.of("project"))}
          </select>
          <label>
            {tr("De")}
            <input type="date" {...props("from")} />
          </label>
          <label>
            {tr("Até")}
            <input type="date" {...props("to")} />
          </label>
        </div>
      )}
      {!lines.length && <Empty title={tr("Nenhuma alteração registrada.")} />}
      {lines.map((e) => {
        const a = e.approval?.suggested || e.actor,
          b = e.before,
          x = e.after;
        const agent = a.source === "token";
        return (
          <section className={"event" + (agent ? " byAgent" : "")} key={e.seq}>
            <small>
              <strong>{a.name}</strong>
              {[
                a.client,
                agent && (a.model ? a.model + (a.modelVersion ? " " + a.modelVersion : "") + " " + tr("(declarado)") : tr("modelo não informado")),
                ctx.by(e.project)?.title,
                when(e.time),
              ]
                .filter(Boolean)
                .map((part) => " · " + part)}
            </small>
            <div>
              {e.approval?.suggested ? (
                <span className="tag">{tr("Sugeriu · {owner} aprovou", { owner: e.approval.by?.name || runtime.owner })}</span>
              ) : agent && e.action !== "sugeriu" ? (
                <span className="tag direct">{tr("Alterou diretamente")}</span>
              ) : null}
              {x?.type === "update"
                ? tr("Registrou avanço em “{title}”", { title: ctx.by(x.parent)?.title || tr("ficha") })
                : e.action === "importou"
                  ? tr("Importou {n} ficha em “{name}”|Importou {n} fichas em “{name}”", { n: e.count, name: e.name })
                  : b && x && x.status !== b.status
                    ? tr("Moveu “{title}” de {from} para {to}", { title: x.title, from: tr(b.status), to: tr(x.status) })
                    : tr(e.action) +
                      " " +
                      (x?.title ||
                        e.change?.data.title ||
                        ctx.by(e.item)?.title ||
                        e.name ||
                        "")}
            </div>
            {x?.type === "update" && <Markdown className="quote" text={x.text} />}
            {e.fields && (
              <details>
                <summary>{tr("Alterações")}</summary>
                {e.fields.map((k) => (
                  <p key={k}>
                    {fixed[k] || k} · {JSON.stringify(b?.[k]) || "—"} →{" "}
                    {JSON.stringify(x[k])}
                  </p>
                ))}
                <button onClick={() => ctx.send("undo/" + e.seq)}>
                  {tr("Desfazer")}
                </button>
              </details>
            )}
          </section>
        );
      })}
    </>
  );
}
function Suggestions({ ctx, pending }) {
  return pending.length ? (
    pending.map((p) => (
      <section className="event" key={p.id}>
        <small>
          {p.actor.name} · {p.actor.client} · {p.actor.model || tr("não informado")}{" "}
          · {when(p.time)}
        </small>
        <h3>
          {ctx.by(p.change.id)?.title || p.change.data.title} ·{" "}
          {ctx.by(p.change.data.parent || p.project)?.title}
        </h3>
        <dl>
          {Object.entries(p.change.data).map(([key, value]: any) => {
            const prior = ctx.by(p.change.id)?.[key];
            const display = (v) =>
              (v && ctx.by(v)?.title) ??
              (typeof v === "object" ? JSON.stringify(v) : String(v || "—"));
            return (
              <div className="line" key={key}>
                <dt>
                  {fixed[key] ||
                    {
                      notes: tr("Notas"),
                      parent: tr("Local"),
                      collection: tr("Coleção"),
                      extra: tr("Campos"),
                      relation: tr("Relação"),
                      target: tr("Destino"),
                      inbox: tr("Entrada"),
                    }[key] ||
                    key}
                </dt>
                <dd>
                  {prior !== undefined && display(prior) + " → "}
                  {display(value)}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="actions">
          <button
            className="primary"
            onClick={() => ctx.send("decision/" + p.id, { approve: true })}
          >
            {tr("Aprovar")}
          </button>
          <button
            onClick={() => ctx.send("decision/" + p.id, { approve: false })}
          >
            {tr("Rejeitar")}
          </button>
        </div>
      </section>
    ))
  ) : (
    <Empty title={tr("Nenhuma sugestão pendente.")}>
      {tr("Quando um agente propuser uma mudança, ela aparece aqui para você aprovar ou rejeitar.")}
    </Empty>
  );
}
function Agents({ ctx, agents }) {
  const [token, set] = state("");
  return (
    <>
      <h2>{tr("Acesso dos agentes")}</h2>
      {agents.map((a) => (
        <div className="line" key={a.id}>
          <div>
            {a.name}
            <small>
              {Object.entries(a.grants)
                .map(([id, v]) => ctx.by(id)?.title + " · " + v)
                .join(" / ")}
            </small>
          </div>
          {a.revoked ? (
            tr("Revogado")
          ) : (
            <button onClick={() => ctx.send("agents/" + a.id + "/revoke")}>
              {tr("Revogar")}
            </button>
          )}
        </div>
      ))}
      <h2>{tr("Novo agente")}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            d = new FormData(form),
            grants = {};
          for (let r of ctx.of("space"))
            if (d.get(r.id)) grants[r.id] = String(d.get(r.id)).split(",");
          ctx.send("agents/new", { name: d.get("name"), grants }, (res) => {
            set(res.token);
            form.reset();
          });
        }}
      >
        <label>
          {tr("Nome")}
          <input required name="name" />
        </label>
        {ctx
          .of("space")
          .filter((r) => !r.private)
          .map((r) => (
            <label key={r.id}>
              {r.title}
              <select name={r.id}>
                <option value="">{tr("Sem acesso")}</option>
                <option value="read">{tr("Leitura")}</option>
                <option value="read,log">{tr("Leitura e registro de avanços")}</option>
                <option value="read,suggest">{tr("Leitura e sugestões")}</option>
                <option value="read,suggest,log">{tr("Leitura, sugestões e avanços")}</option>
                <option value="read,suggest,log,write">{tr("Incluir escrita direta")}</option>
              </select>
            </label>
          ))}
        <p className="hint">
          {tr("Projetos privados e seus descendentes ficam excluídos. Sugestões esperam sua aprovação; avanços são anotações que o agente só acrescenta, sem poder editar a ficha.")}
        </p>
        <button className="primary">{tr("Gerar token")}</button>
      </form>
      <Feeds ctx={ctx} />
      {token && (
        <Dialog close={() => set("")}>
          <h2>{tr("Copie agora")}</h2>
          <p>{tr("Este token só será exibido uma vez.")}</p>
          <textarea readOnly value={token} />
          <button onClick={() => navigator.clipboard.writeText(token)}>
            {tr("Copiar")}
          </button>
        </Dialog>
      )}
    </>
  );
}
