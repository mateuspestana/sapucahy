// Project graph as a technical map: hierarchical layout (dagre), nodes tinted
// by status, labelled edges and an impact mode that traces what a task holds up.
import React, { useMemo, useState } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
  Handle,
  Position,
} from "@xyflow/react";
import { Graph as DGraph, layout } from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";
import { statusKey, date, Empty } from "./lib";
import { tr } from "./i18n";

const W = 200,
  H = 70;

function TaskNode({ data }: any) {
  return (
    <div
      className={
        "node st-" + statusKey(data.status) + (data.focus ? " focus" : "") + (data.dim ? " dim" : "") + (data.hit ? " hit" : "")
      }
    >
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <strong>{data.title}</strong>
      <small>
        <i className={"dot st-" + statusKey(data.status)} aria-hidden="true" />
        {tr(data.status)}
        {data.due && " · " + date(data.due)}
        {data.owner && " · " + data.owner}
      </small>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}
const nodeTypes = { task: TaskNode };
// Edges always point from what comes first to what comes after.
const flow = (l) =>
  l.relation === "gera"
    ? { from: l.parent, to: l.target, label: tr("gera") }
    : l.relation === "substitui"
      ? { from: l.target, to: l.parent, label: tr("substituída por") }
      : { from: l.target, to: l.parent, label: tr("libera") };

export default function Graph({ ctx, List, options }) {
  const links = ctx
    .of("link")
    .filter((l) => !ctx.by(l.parent)?.archived && !ctx.by(l.target)?.archived);
  const linked = new Set(links.flatMap((l) => [l.parent, l.target]));
  const fallback =
    ctx.items.find((t) => t.status === "Bloqueado" && linked.has(t.id)) ||
    ctx.items.find((t) => linked.has(t.id)) ||
    ctx.items[0];
  const [focus, setFocus] = useState("");
  const [depth, setDepth] = useState(2);
  const [impact, setImpact] = useState(false);
  const id = ctx.by(focus) ? focus : fallback?.id;

  // "A depende de B": B holds A up. Impact follows dependents transitively.
  const dependents = (start) => {
    const seen = new Set<string>(),
      queue = [start];
    while (queue.length) {
      const x = queue.shift();
      for (const l of links)
        if (l.relation === "depende de" && l.target === x && !seen.has(l.parent)) {
          seen.add(l.parent);
          queue.push(l.parent);
        }
    }
    return seen;
  };

  const { nodes, edges, held } = useMemo(() => {
    if (!id) return { nodes: [], edges: [], held: new Set<string>() };
    const ids = new Set([id]);
    for (let i = 0; i < depth; i++)
      for (const l of links)
        if (ids.has(l.parent) || ids.has(l.target)) {
          ids.add(l.parent);
          ids.add(l.target);
        }
    const held = dependents(id);
    if (impact) held.forEach((x) => ids.add(x));
    const shown = links.filter((l) => ids.has(l.parent) && ids.has(l.target));
    const g = new DGraph();
    g.setGraph({ rankdir: "LR", nodesep: 22, ranksep: 64, marginx: 20, marginy: 20 });
    g.setDefaultEdgeLabel(() => ({}));
    ids.forEach((n) => g.setNode(n, { width: W, height: H }));
    shown.forEach((l) => {
      const f = flow(l);
      g.setEdge(f.from, f.to);
    });
    layout(g);
    const nodes = [...ids].map((n) => {
      const t = ctx.by(n),
        p = g.node(n);
      return {
        id: n,
        type: "task",
        position: { x: p.x - W / 2, y: p.y - H / 2 },
        data: {
          title: t.title,
          status: t.status,
          due: t.due,
          owner: t.owner,
          focus: n === id,
          hit: impact && held.has(n),
          dim: impact && n !== id && !held.has(n),
        },
      };
    });
    const edges = shown.map((l) => {
      const f = flow(l);
      const hot =
        impact && l.relation === "depende de" && (f.from === id || held.has(f.from)) && held.has(f.to);
      return {
        id: l.id,
        source: f.from,
        target: f.to,
        label: f.label,
        className: "rel " + (hot ? "hot" : impact ? "dim" : ""),
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      };
    });
    return { nodes, edges, held };
  }, [id, depth, impact, links.length, ctx.items]);

  if (!id) return <Empty title={tr("Nenhuma ficha neste projeto.")}>{tr("Crie fichas e relacione-as para ver o mapa.")}</Empty>;

  return (
    <>
      <div className="tools">
        <label className="field">
          {tr("Centro")}
          <select
            aria-label={tr("Centro do grafo")}
            value={id}
            onChange={(e) => {
              setFocus(e.target.value);
              setDepth(2);
            }}
          >
            {options(ctx.items)}
          </select>
        </label>
        <button onClick={() => setDepth(depth + 1)}>{tr("Expandir vizinhos")}</button>
        <label className="inline">
          <input type="checkbox" checked={impact} onChange={(e) => setImpact(e.target.checked)} />
          {tr("Mostrar impacto")}
        </label>
        <span className="legend">{tr("As setas vão do que vem antes para o que vem depois.")}</span>
      </div>
      {impact && (
        <p className="impact" role="status">
          {held.size
            ? tr("“{title}” segura {n} ficha.|“{title}” segura {n} fichas.", { title: ctx.by(id).title, n: held.size })
            : tr("Nada depende de “{title}”.", { title: ctx.by(id).title })}
        </p>
      )}
      <div className="graph">
        <ReactFlow
          key={id + depth + (impact ? "i" : "") + nodes.length}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          fitView
          fitViewOptions={{ padding: 0.06, maxZoom: 1.1 }}
          minZoom={0.3}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, n) => (n.id === id ? ctx.edit(ctx.by(n.id)) : setFocus(n.id))}
          onNodeDoubleClick={(_, n) => ctx.edit(ctx.by(n.id))}
        >
          <Background variant={BackgroundVariant.Lines} gap={24} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <p className="hint">{tr("Clique num nó para centralizar; clique no centro ou dê dois cliques para abrir a ficha.")}</p>
      <h3>{tr("Dependem desta ficha")}</h3>
      <List
        ctx={ctx}
        items={links
          .filter((l) => l.target === id && l.relation === "depende de")
          .map((l) => ctx.by(l.parent))}
        empty={tr("Nenhuma ficha depende desta.")}
      />
    </>
  );
}
