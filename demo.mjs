// Fictitious demo data: every name, project and person here is invented.
// Used by `npm run seed:demo`, by the end-to-end test and for screenshots.
import { localDay, shift } from "./recurrence.mjs";

/**
 * @param {(route: string, body?: any, token?: string) => Promise<any>} post
 *   Sends a POST to /api/v1/<route> as the owner, or as an agent when token is set.
 */
export async function seedDemo(post) {
  const day = localDay();
  const make = (type, data) => post("changes", { type, data });

  const produto = await make("space", { title: "Produto", color: "#3d7d63", summary: "Apps e sites em desenvolvimento." });
  const estudos = await make("space", { title: "Estudos", color: "#7a5ba6" });
  const casa = await make("space", { title: "Casa", color: "#c98a2b" });

  const orion = await make("project", {
    parent: produto.id,
    title: "Orion",
    template: "Software",
    summary:
      "App de reservas para estúdios de música.\n\n**Objetivo do trimestre:** beta fechado com 20 estúdios.\n\n- Pagamentos por Pix e cartão\n- Agenda compartilhada com o estúdio",
  });
  const pagamentos = await make("project", { parent: orion.id, title: "Pagamentos", template: "Software" });
  const atlas = await make("project", { parent: produto.id, title: "Atlas", template: "Software", summary: "Site institucional e blog." });
  const dissertacao = await make("project", { parent: estudos.id, title: "Dissertação", template: "Pesquisa" });
  const horta = await make("project", { parent: casa.id, title: "Horta", template: "Orientações" });
  const saude = await make("project", { parent: casa.id, title: "Saúde" }); // fica privado automaticamente

  const backlog = await make("collection", {
    parent: orion.id,
    title: "Backlog",
    fields: [
      { name: "Área", type: "seleção", options: ["Front", "Back", "Dados"] },
      { name: "Estimativa", type: "número" },
      { name: "Revisado", type: "checkbox" },
    ],
  });
  const leituras = await make("collection", {
    parent: dissertacao.id,
    title: "Leituras",
    fields: [
      { name: "Autor", type: "texto" },
      { name: "Ano", type: "número" },
      { name: "Link", type: "URL" },
    ],
  });

  const task = (data) => make("task", { status: "A fazer", ...data });
  const modelar = await task({
    parent: orion.id, collection: backlog.id, title: "Modelar dados de reservas", status: "Em andamento",
    owner: "Ana", next: "Fechar o esquema de horários recorrentes", due: day, priority: day,
    extra: { Área: "Dados", Estimativa: 5 },
    checklist: [
      { text: "Tabela de estúdios", done: true },
      { text: "Tabela de salas", done: true },
      { text: "Horários recorrentes", done: false },
    ],
  });
  const api = await task({
    parent: orion.id, collection: backlog.id, title: "API de reservas", status: "Bloqueado",
    owner: "Bruno", next: "Esperar o esquema de dados", due: shift(day, 3), extra: { Área: "Back", Estimativa: 8 },
  });
  const checkout = await task({
    parent: pagamentos.id, collection: backlog.id, title: "Tela de checkout", owner: "Carla",
    next: "Rascunhar fluxo no celular", due: shift(day, 6), extra: { Área: "Front", Estimativa: 3 },
  });
  const pix = await task({
    parent: pagamentos.id, collection: backlog.id, title: "Integrar Pix", status: "Aguardando",
    owner: "Banco parceiro", next: "Cobrar credenciais de homologação", follow: day, extra: { Área: "Back" },
  });
  const beta = await task({ parent: orion.id, collection: backlog.id, title: "Lançar beta fechado", due: shift(day, 21), next: "Listar estúdios convidados" });
  await task({ parent: orion.id, collection: backlog.id, title: "Revisar textos do onboarding", status: "Em revisão", owner: "Ana", next: "Ler com o time de suporte", extra: { Área: "Front", Revisado: false } });
  await task({ parent: orion.id, collection: backlog.id, title: "Configurar monitoramento", status: "Concluído", owner: "Bruno", extra: { Área: "Back", Revisado: true } });
  await task({ parent: atlas.id, title: "Escrever post de lançamento", status: "Em andamento", next: "Primeiro rascunho até o almoço", due: shift(day, 1), priority: day });
  await task({ parent: atlas.id, title: "Trocar fotos da página inicial", due: shift(day, -2), owner: "Carla" });
  await task({ parent: atlas.id, title: "Ideia: newsletter mensal", inbox: true });
  await task({ parent: dissertacao.id, collection: leituras.id, title: "Ler capítulo sobre métodos mistos", status: "Em andamento", next: "Fichar seções 2 e 3", due: shift(day, 2), extra: { Autor: "Autora fictícia", Ano: 2021 } });
  await task({ parent: dissertacao.id, title: "Reunião de orientação", due: shift(day, 4), owner: "Orientadora", follow: shift(day, 2), next: "Levar sumário revisado" });
  await task({ parent: horta.id, title: "Regar as mudas", due: day, repeat: { mode: "calendar", frequency: "daily", interval: 2 } });
  await task({ parent: horta.id, title: "Comprar adubo orgânico", inbox: true });
  await task({ parent: saude.id, title: "Marcar exame de rotina", due: shift(day, 5) });

  await make("link", { parent: api.id, target: modelar.id, relation: "depende de" });
  await make("link", { parent: checkout.id, target: api.id, relation: "depende de" });
  await make("link", { parent: beta.id, target: checkout.id, relation: "depende de" });
  await make("link", { parent: beta.id, target: pix.id, relation: "depende de" });
  await make("link", { parent: modelar.id, target: api.id, relation: "gera" });

  const at = (h) => new Date(Date.parse(day + "T" + h + ":00-03:00")).toISOString();
  await make("block", { parent: modelar.id, start: at("09:00"), end: at("11:00") });
  await make("block", { parent: modelar.id, start: at("14:00"), end: at("15:30") });

  const assistant = await post("agents/new", {
    name: "Assistente de código",
    grants: { [produto.id]: ["read", "suggest", "log"] },
  });
  const studyBot = await post("agents/new", { name: "Bot de estudos", grants: { [estudos.id]: ["read", "suggest"] } });

  await post("log", { parent: modelar.id, text: "Esquema de **estúdios** e **salas** pronto. Falta resolver horários recorrentes; proposta em `docs/horarios.md`." }, assistant.token);
  await post("log", { parent: orion.id, text: "Semana: modelagem avançou, API segue bloqueada pelo esquema. Risco no prazo do checkout." }, assistant.token);
  const proposal = await post(
    "propose",
    { type: "task", id: checkout.id, version: 1, data: { next: "Validar o fluxo com dois estúdios piloto" } },
    assistant.token,
  );

  return { day, produto, estudos, casa, orion, pagamentos, atlas, dissertacao, horta, saude, backlog, leituras, modelar, api, checkout, pix, beta, assistant, studyBot, proposal };
}
