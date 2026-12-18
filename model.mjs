import statuses from "./statuses.json" with { type: "json" };
export const isOpen = (r) => !["Concluído", "Cancelado"].includes(r.status);
import { z } from "zod";
const id = z.string().uuid(),
  name = z.string().trim().min(1).max(180),
  text = z.string().max(12000),
  day = z.iso.date().or(z.literal("")),
  flag = z.boolean();
const field = z.strictObject({
  name,
  type: z.enum(["texto", "número", "data", "seleção", "checkbox", "URL"]),
  options: z.array(name).optional(),
});
const base = { title: name, archived: flag.optional() };
const project = {
  ...base,
  summary: text.optional(),
  private: flag.optional(),
  template: z.enum(["Software", "Pesquisa", "Orientações"]).optional(),
  blocks: z
    .array(
      z.enum([
        "Resumo",
        "Próximos passos",
        "Quadro",
        "Tabela",
        "Calendário",
        "Grafo",
        "Histórico",
      ]),
    )
    .max(7)
    .optional(),
};
// read: consultar · suggest: propor mudanças · log: anexar atualizações
// (append-only, sem aprovação) · write: alterar diretamente.
export const rights = ["read", "suggest", "log", "write"];
export const models = {
  space: z.strictObject({
    ...project,
    color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  }),
  project: z.strictObject({ ...project, parent: id }),
  collection: z.strictObject({
    ...base,
    parent: id,
    fields: z.array(field).max(60),
  }),
  task: z.strictObject({
    ...base,
    parent: id,
    collection: id.optional(),
    status: z.enum(statuses),
    checklist: z
      .array(
        z.strictObject({
          text: z.string().trim().min(1).max(500),
          done: z.boolean(),
        }),
      )
      .max(200)
      .optional(),
    owner: z.string().max(180).optional(),
    due: day.optional(),
    repeat: z
      .strictObject({
        mode: z.enum(["completion", "calendar"]),
        frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
        interval: z.number().int().min(1).max(365),
        until: day.optional(),
        anchor: z.number().int().min(1).max(31).optional(),
      })
      .nullable()
      .optional(),
    next: text.optional(),
    notes: text.optional(),
    follow: day.optional(),
    priority: day.optional(),
    inbox: flag.optional(),
    extra: z.record(name, z.union([text, z.number(), flag])).optional(),
  }),
  block: z.strictObject({
    parent: id,
    start: z.iso.datetime(),
    end: z.iso.datetime(),
    archived: flag.optional(),
  }),
  link: z.strictObject({
    parent: id,
    target: id,
    relation: z.enum(["depende de", "gera", "substitui"]),
    archived: flag.optional(),
  }),
  update: z.strictObject({
    parent: id,
    text: z.string().trim().min(1).max(12000),
    archived: flag.optional(),
  }),
  view: z.strictObject({
    ...base,
    parent: id,
    mode: z.enum(["Tabela", "Quadro", "Calendário"]),
    columns: z.array(name),
    filter: text,
    sort: name,
    desc: flag,
    group: z.string(),
    status: z.string(),
  }),
};
export const change = z.strictObject({
  type: z.enum(Object.keys(models)),
  id: id.optional(),
  version: z.number().int().positive().optional(),
  data: z.record(z.string(), z.unknown()),
});
export const access = z.record(
  id,
  z.array(z.enum(rights)),
);
export const grant = z.strictObject({ name, grants: access });
export const secret = z.strictObject({
  password: z.string().min(12).max(256),
  code: z.string().optional(),
});
export const logEntry = z.strictObject({
  parent: id,
  text: z.string().trim().min(1).max(12000),
});
export const feed = z.strictObject({
  name,
  spaces: z.array(id).min(1).max(100),
  private: flag.optional(),
});
const importRow = z.strictObject({
  title: name,
  status: z.enum(statuses).optional(),
  owner: z.string().max(180).optional(),
  due: day.optional(),
  follow: day.optional(),
  next: text.optional(),
  notes: text.optional(),
  extra: z.record(name, z.union([text, z.number(), flag])).optional(),
});
export const importBatch = z.strictObject({
  collection: id,
  rows: z.array(importRow).min(1).max(2000),
});

// Response shapes, published in /openapi.json so agents can rely on them.
const actor = z.looseObject({
  id: z.string(),
  name: z.string(),
  client: z.string().optional(),
  model: z.string().optional(),
  modelVersion: z.string().optional(),
  source: z.string().optional(),
  provenance: z.string().optional(),
});
const record = z.looseObject({
  id,
  type: z.enum(Object.keys(models)),
  version: z.number().int(),
  updated: z.iso.datetime(),
  parent: id.optional(),
  title: z.string().optional(),
  status: z.string().optional(),
});
const event = z.looseObject({
  seq: z.number().int(),
  actor,
  action: z.string(),
  time: z.iso.datetime(),
  space: z.string().optional(),
  project: z.string().optional(),
  item: z.string().optional(),
  refs: z.array(z.string()).optional(),
  fields: z.array(z.string()).optional(),
  approval: z.unknown().optional(),
});
const proposal = z.looseObject({
  id,
  state: z.enum(["pendente", "aprovada", "rejeitada"]),
  change: z.unknown(),
  actor,
  time: z.iso.datetime(),
  result: z.string().optional(),
});
const occurrence = z.object({
  series: id,
  version: z.number().int(),
  due: z.iso.date(),
  title: z.string(),
});
export const responses = {
  ok: z.object({ ok: z.boolean() }),
  session: z.object({
    logged: z.boolean(),
    setup: z.boolean(),
    owner: z.string(),
    timezone: z.string(),
    version: z.string(),
    actor: actor.optional(),
    grants: z.record(z.string(), z.array(z.enum(rights))).optional(),
  }),
  record,
  records: z.array(record),
  event,
  events: z.array(event),
  proposal,
  proposals: z.array(proposal),
  occurrences: z.array(occurrence),
  graph: z.object({ nodes: z.array(record), links: z.array(record) }),
  context: z.object({
    root: record,
    tasks: z.array(record),
    dependencies: z.array(record),
    updates: z.array(record),
    recent: z.array(event),
  }),
  review: z.object({
    day: z.iso.date(),
    stale: z.number().int(),
    lastReview: z.string().nullable(),
    inbox: z.array(record),
    projects: z.array(record),
    staleTasks: z.array(record),
    followUps: z.array(record),
    overdue: z.array(record),
    upcoming: z.array(record),
    blocked: z.array(z.object({ task: record, affects: z.array(record) })),
  }),
  skill: z.object({
    name: z.string(),
    version: z.string(),
    files: z.record(z.string(), z.string()),
  }),
};

export const parse = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success)
    fail(
      422,
      "Dados inválidos. Confira " +
        result.error.issues.map((i) => i.path.join(".")).join(", "),
    );
  return result.data;
};
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function validateExtra(fields, extra = {}) {
  for (const [key, v] of Object.entries(extra)) {
    const field = fields.find((f) => f.name === key);
    if (!field) fail(422, "Campo desconhecido: " + key);
    parse(
      {
        texto: text,
        número: z.number(),
        data: day,
        seleção: z.enum(field.options || []),
        checkbox: flag,
        URL: z.url({ protocol: /^https?$/ }),
      }[field.type],
      v,
    );
  }
}
