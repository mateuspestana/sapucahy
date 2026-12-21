// Mapa de dependências: todas as fichas ligadas de um escopo (projeto, Space
// ou o planner inteiro) em camadas (dagre), tingidas pelo status. Clicar numa
// ficha destaca a cadeia dela, o que vem antes e o que vem depois, sem refazer
// o layout.
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
  Handle,
  Position,
  type ReactFlowInstance,
} from "@xyflow/react";
import { Graph as DGraph, layout } from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";
import { statusKey, date, Empty, isOpen } from "./lib";
import { flow, reach, placeOf } from "./deps";
import { tr } from "./i18n";

const W = 210;

function TaskNode({ data }: any) {
  return (
    <div
      className={
        "node st-" +
        statusKey(data.status) +
        (data.focus ? " focus" : "") +
        (data.dim ? " dim" : "") +
        (data.hit ? " hit" : "") +
        (data.ext ? " ext" : "")
      }
      style={data.color ? ({ "--space": data.color } as any) : undefined}
    >
      <Handle
        type="target"
        position={data.vertical ? Position.Top : Position.Left}
        isConnectable={false}
      />
      {data.place && <span className="where">{data.place}</span>}
      <strong title={data.title}>{data.title}</strong>
      <small>
        <i className={"dot st-" + statusKey(data.status)} aria-hidden="true" />
        {tr(data.status)}
        {data.due && " · " + date(data.due)}
        {data.owner && " · " + data.owner}
      </small>
      <Handle
        type="source"
        position={data.vertical ? Position.Bottom : Position.Right}
        isConnectable={false}
      />
    </div>
  );
}
const nodeTypes = { task: TaskNode };

export default function Graph({ ctx, scope, global = false, focus = "" }) {
  const rows = ctx.rows;
  const index = useMemo(
    () => new Map<string, any>(rows.map((r: any) => [r.id, r])),
    [rows],
  );
  const by = (id: string) => index.get(id);
  const spaces = ctx.of("space");
  const [space, setSpace] = useState("");
  const [done, setDone] = useState(false);
  const [sel, setSel] = useState(focus);
  const [find, setFind] = useState("");
  const flowRef = useRef<ReactFlowInstance | null>(null);
  // Em tela estreita as camadas descem em vez de irem para a direita.
  const vertical = useMemo(
    () => window.matchMedia("(max-width: 700px)").matches,
    [],
  );

  const spaceOf = (r) => {
    let s = r;
    while (s && s.parent) s = by(s.parent);
    return s;
  };
  const visible = (r) =>
    r && r.type === "task" && !r.archived && (done || isOpen(r));
  // scope chega como um array novo a cada render; a assinatura evita refazer o layout.
  const scopeKey = scope.map((t) => t.id).join();
  const inScope = useMemo(
    () =>
      new Set<string>(
        scope
          .filter((t) => visible(t) && (!space || spaceOf(t)?.id === space))
          .map((t) => t.id),
      ),
    [scopeKey, done, space, index],
  );
  const links = useMemo(
    () =>
      rows.filter(
        (l) =>
          l.type === "link" &&
          !l.archived &&
          visible(by(l.parent)) &&
          visible(by(l.target)) &&
          (inScope.has(l.parent) || inScope.has(l.target)),
      ),
    [rows, inScope],
  );

  const { base, ids, unlinked, shape } = useMemo(() => {
    const ids = new Set<string>(
      links.flatMap((l: any) => [l.parent, l.target]),
    );
    const multi = new Set([...ids].map((n) => placeOf(by(n), by)?.id)).size > 1;
    const H = multi ? 86 : 70;
    const g = new DGraph();
    g.setGraph({
      rankdir: vertical ? "TB" : "LR",
      nodesep: vertical ? 16 : 20,
      ranksep: vertical ? 44 : 70,
      marginx: 24,
      marginy: 24,
    });
    g.setDefaultEdgeLabel(() => ({}));
    ids.forEach((n) => g.setNode(n, { width: W, height: H }));
    links.forEach((l) => {
      const f = flow(l);
      g.setEdge(f.from, f.to);
    });
    layout(g);
    const size = g.graph();
    const base = [...ids].map((n) => {
      const t = by(n),
        p = g.node(n);
      return {
        id: n,
        type: "task",
        position: { x: p.x - W / 2, y: p.y - H / 2 },
        data: {
          title: t.title,
          status: t.status,
          due: t.due,
          owner: multi ? "" : t.owner,
          place: multi ? placeOf(t, by)?.title : "",
          color: global ? spaceOf(t)?.color : "",
          ext: !inScope.has(n),
          vertical,
        },
      };
    });
    return {
      base,
      ids,
      unlinked: [...inScope].filter((n) => !ids.has(n)).length,
      shape: { w: size.width || 1, h: size.height || 1 },
    };
  }, [links, index]);

  const active = ids.has(sel) ? sel : "";
  const { up, down } = useMemo(
    () =>
      active
        ? { up: reach(links, active, "up"), down: reach(links, active, "down") }
        : { up: new Set<string>(), down: new Set<string>() },
    [active, links],
  );
  const chain = (n) => n === active || up.has(n) || down.has(n);

  const nodes = useMemo(
    () =>
      base.map((n) => ({
        ...n,
        data: {
          ...n.data,
          focus: n.id === active,
          hit: !!active && n.id !== active && chain(n.id),
          dim: !!active && !chain(n.id),
        },
      })),
    [base, active, up, down],
  );
  const edges = useMemo(
    () =>
      links.map((l) => {
        const f = flow(l);
        const side = (set) =>
          (f.from === active || set.has(f.from)) &&
          (f.to === active || set.has(f.to));
        const hot = !!active && (side(up) || side(down));
        return {
          id: l.id,
          source: f.from,
          target: f.to,
          label: f.label,
          className: "rel " + (hot ? "hot" : active ? "dim" : ""),
          markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
        };
      }),
    [links, active, up, down],
  );

  const fit = (only?: string[]) =>
    requestAnimationFrame(() =>
      flowRef.current?.fitView({
        nodes: only?.map((id) => ({ id })),
        padding: 0.12,
        maxZoom: 1.1,
        duration: 280,
      }),
    );
  const choose = (id: string) => {
    setSel(id);
    if (!id) return fit();
    fit([id, ...reach(links, id, "up"), ...reach(links, id, "down")]);
  };
  // "Ver no mapa" a partir da ficha: todos os Spaces, com a ficha em foco.
  useEffect(() => {
    if (!focus) return;
    setSpace("");
    if (by(focus) && !isOpen(by(focus))) setDone(true);
    setSel(focus);
  }, [focus]);
  useEffect(() => {
    if (flowRef.current) active ? fit([active, ...up, ...down]) : fit();
  }, [base.length, space, done, active && "focus"]);

  const findList = useMemo(
    () =>
      base.map(
        (n) => n.data.title + (n.data.place ? " · " + n.data.place : ""),
      ),
    [base],
  );
  const pickFound = (text: string) => {
    const i = findList.indexOf(text);
    if (i < 0) return setFind(text);
    choose(base[i].id);
    setFind("");
  };

  const me = active && by(active);
  return (
    <>
      <div className="tools mapTools">
        {global && (
          <select
            aria-label={tr("Filtrar por Space")}
            value={space}
            onChange={(e) => setSpace(e.target.value)}
          >
            <option value="">{tr("Todos os Spaces")}</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        )}
        <input
          list="map-find"
          aria-label={tr("Encontrar ficha no mapa")}
          placeholder={tr("Encontrar ficha no mapa")}
          value={find}
          onChange={(e) => pickFound(e.target.value)}
        />
        <datalist id="map-find">
          {findList.map((t, i) => (
            <option key={base[i].id} value={t} />
          ))}
        </datalist>
        <label className="inline">
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => setDone(e.target.checked)}
          />
          {tr("Mostrar concluídas")}
        </label>
        <span className="legend">
          {tr("As setas vão do que vem antes para o que vem depois.")}
        </span>
      </div>
      {me ? (
        <div className="mapBar" role="status">
          <i className={"dot st-" + statusKey(me.status)} aria-hidden="true" />
          <strong>{me.title}</strong>
          <span>
            {tr("Antes dela: {a} · Depois dela: {b}", {
              a: up.size,
              b: down.size,
            })}
          </span>
          <button
            type="button"
            className="primary"
            onClick={() => ctx.edit(me)}
          >
            {tr("Abrir ficha")}
          </button>
          <button type="button" onClick={() => choose("")}>
            {tr("Ver tudo")}
          </button>
        </div>
      ) : (
        sel &&
        by(sel) &&
        base.length > 0 && (
          <p className="hint">
            {tr("“{title}” não tem ligações visíveis aqui.", {
              title: by(sel).title,
            })}
          </p>
        )
      )}
      {base.length ? (
        // Altura da caixa = proporção do desenho na largura disponível (cqw),
        // entre 300px e 70% da tela; sem faixa vazia em mapas largos e baixos.
        <div className="graphBox">
          <div
            className="graph"
            style={{
              height: `clamp(300px, min(calc(100cqw * ${shape.h / shape.w}), ${Math.round(shape.h * 1.1)}px), 70vh)`,
            }}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              nodesDraggable={false}
              nodesConnectable={false}
              onInit={(inst) => {
                flowRef.current = inst;
                if (active) fit([active, ...up, ...down]);
              }}
              fitView
              fitViewOptions={{ padding: 0.08, maxZoom: 1.1 }}
              minZoom={0.12}
              proOptions={{ hideAttribution: true }}
              onNodeClick={(_, n) =>
                n.id === active ? ctx.edit(by(n.id)) : choose(n.id)
              }
              onNodeDoubleClick={(_, n) => ctx.edit(by(n.id))}
              onPaneClick={() => active && choose("")}
            >
              <Background variant={BackgroundVariant.Lines} gap={24} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </div>
      ) : (
        <Empty title={tr("Nenhuma dependência aqui.")}>
          {tr(
            "Abra uma ficha e use “Esta ficha espera por…” para ligar outra.",
          )}
        </Empty>
      )}
      <p className="hint">
        {tr(
          "Clique numa ficha para destacar o que vem antes e depois dela; clique de novo para abri-la.",
        )}
        {unlinked > 0 &&
          " " +
            tr(
              "{n} ficha sem ligações fica fora do mapa.|{n} fichas sem ligações ficam fora do mapa.",
              { n: unlinked },
            )}
      </p>
    </>
  );
}
