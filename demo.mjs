// Fictitious demo data: every name, project and person here is invented.
// Used by `npm run seed:demo`, by the end-to-end test and for screenshots.
// Texts come in every interface language; stored status values stay in pt-BR.
import { localDay, shift } from "./recurrence.mjs";
import { CODES } from "./locale.mjs";

// [pt, en, es, fr, it, la, ru, zh]
const T = {
  produto: ["Produto", "Product", "Producto", "Produit", "Prodotto", "Productum", "Продукт", "产品"],
  produtoSummary: ["Apps e sites em desenvolvimento.", "Apps and websites in development.", "Apps y sitios en desarrollo.", "Applications et sites en développement.", "App e siti in sviluppo.", "Applicationes et situs in opere.", "Приложения и сайты в разработке.", "开发中的应用和网站。"],
  estudos: ["Estudos", "Studies", "Estudios", "Études", "Studi", "Studia", "Учёба", "学习"],
  casa: ["Casa", "Home", "Casa", "Maison", "Casa", "Domus", "Дом", "家"],
  orionSummary: [
    "App de reservas para estúdios de música.\n\n**Objetivo do trimestre:** beta fechado com 20 estúdios.\n\n- Pagamentos por Pix e cartão\n- Agenda compartilhada com o estúdio",
    "Booking app for music studios.\n\n**Quarter goal:** closed beta with 20 studios.\n\n- Instant payments and cards\n- Calendar shared with the studio",
    "App de reservas para estudios de música.\n\n**Objetivo del trimestre:** beta cerrada con 20 estudios.\n\n- Pagos instantáneos y con tarjeta\n- Agenda compartida con el estudio",
    "Application de réservation pour studios de musique.\n\n**Objectif du trimestre :** bêta fermée avec 20 studios.\n\n- Virements instantanés et carte\n- Agenda partagé avec le studio",
    "App di prenotazione per studi di registrazione.\n\n**Obiettivo del trimestre:** beta chiusa con 20 studi.\n\n- Bonifici istantanei e carta\n- Agenda condivisa con lo studio",
    "Applicatio reservationum pro officinis musicis.\n\n**Propositum trimestre:** beta clausa cum XX officinis.\n\n- Solutiones instantaneae et chartae\n- Kalendarium cum officina communicatum",
    "Приложение для бронирования музыкальных студий.\n\n**Цель квартала:** закрытая бета с 20 студиями.\n\n- Быстрые платежи и карты\n- Общее расписание со студией",
    "音乐工作室预订应用。\n\n**本季度目标：**与 20 家工作室进行封闭测试。\n\n- 即时支付和银行卡\n- 与工作室共享日程",
  ],
  pagamentos: ["Pagamentos", "Payments", "Pagos", "Paiements", "Pagamenti", "Solutiones", "Платежи", "支付"],
  atlasSummary: ["Site institucional e blog.", "Company website and blog.", "Sitio institucional y blog.", "Site institutionnel et blog.", "Sito istituzionale e blog.", "Situs publicus et commentarius.", "Корпоративный сайт и блог.", "官网和博客。"],
  dissertacao: ["Dissertação", "Dissertation", "Tesis", "Mémoire", "Tesi", "Dissertatio", "Диссертация", "论文"],
  horta: ["Horta", "Garden", "Huerto", "Potager", "Orto", "Hortus", "Огород", "菜园"],
  saude: ["Saúde", "Health", "Salud", "Santé", "Salute", "Valetudo", "Здоровье", "健康"],
  backlog: ["Backlog", "Backlog", "Backlog", "Backlog", "Backlog", "Acervus", "Бэклог", "待办池"],
  leituras: ["Leituras", "Readings", "Lecturas", "Lectures", "Letture", "Lectiones", "Чтение", "阅读"],
  area: ["Área", "Area", "Área", "Domaine", "Area", "Regio", "Область", "领域"],
  dados: ["Dados", "Data", "Datos", "Données", "Dati", "Data", "Данные", "数据"],
  estimativa: ["Estimativa", "Estimate", "Estimación", "Estimation", "Stima", "Aestimatio", "Оценка", "估算"],
  revisado: ["Revisado", "Reviewed", "Revisado", "Relu", "Rivisto", "Recognitum", "Проверено", "已审阅"],
  autor: ["Autor", "Author", "Autor", "Auteur", "Autore", "Auctor", "Автор", "作者"],
  ano: ["Ano", "Year", "Año", "Année", "Anno", "Annus", "Год", "年份"],
  modelar: ["Modelar dados de reservas", "Model booking data", "Modelar datos de reservas", "Modéliser les réservations", "Modellare le prenotazioni", "Data reservationum describere", "Смоделировать бронирования", "设计预订数据模型"],
  modelarNext: ["Fechar o esquema de horários recorrentes", "Finish the recurring time-slot schema", "Cerrar el esquema de horarios recurrentes", "Boucler le schéma des créneaux récurrents", "Chiudere lo schema degli orari ricorrenti", "Formam horarum iteratarum perficere", "Доделать схему повторяющихся слотов", "完成周期时段的数据结构"],
  check1: ["Tabela de estúdios", "Studios table", "Tabla de estudios", "Table des studios", "Tabella degli studi", "Tabula officinarum", "Таблица студий", "工作室表"],
  check2: ["Tabela de salas", "Rooms table", "Tabla de salas", "Table des salles", "Tabella delle sale", "Tabula conclavium", "Таблица залов", "房间表"],
  check3: ["Horários recorrentes", "Recurring time slots", "Horarios recurrentes", "Créneaux récurrents", "Orari ricorrenti", "Horae iteratae", "Повторяющиеся слоты", "周期时段"],
  api: ["API de reservas", "Booking API", "API de reservas", "API de réservation", "API delle prenotazioni", "API reservationum", "API бронирований", "预订 API"],
  apiNext: ["Esperar o esquema de dados", "Wait for the data schema", "Esperar el esquema de datos", "Attendre le schéma de données", "Aspettare lo schema dei dati", "Formam datorum exspectare", "Дождаться схемы данных", "等待数据结构"],
  checkout: ["Tela de checkout", "Checkout screen", "Pantalla de pago", "Écran de paiement", "Schermata di checkout", "Pagina solutionis", "Экран оплаты", "结账页面"],
  checkoutNext: ["Rascunhar fluxo no celular", "Sketch the mobile flow", "Bosquejar el flujo en el móvil", "Esquisser le parcours mobile", "Abbozzare il flusso su mobile", "Iter in telephono adumbrare", "Набросать сценарий на телефоне", "画出手机端流程草图"],
  pix: ["Integrar Pix", "Add instant payments", "Integrar pagos instantáneos", "Intégrer le virement instantané", "Integrare i bonifici istantanei", "Solutiones instantaneas iungere", "Подключить быстрые платежи", "接入即时支付"],
  banco: ["Banco parceiro", "Partner bank", "Banco socio", "Banque partenaire", "Banca partner", "Argentaria socia", "Банк-партнёр", "合作银行"],
  pixNext: ["Cobrar credenciais de homologação", "Chase the sandbox credentials", "Reclamar credenciales de prueba", "Relancer pour les accès de test", "Sollecitare le credenziali di test", "Tesseras probationis repetere", "Запросить тестовые доступы", "催要测试环境凭证"],
  beta: ["Lançar beta fechado", "Launch closed beta", "Lanzar beta cerrada", "Lancer la bêta fermée", "Lanciare la beta chiusa", "Betam clausam emittere", "Запустить закрытую бету", "发布封闭测试版"],
  betaNext: ["Listar estúdios convidados", "List invited studios", "Listar estudios invitados", "Lister les studios invités", "Elencare gli studi invitati", "Officinas invitatas enumerare", "Составить список студий", "列出受邀工作室"],
  onboarding: ["Revisar textos do onboarding", "Review onboarding copy", "Revisar textos del onboarding", "Relire les textes d’accueil", "Rivedere i testi di benvenuto", "Textus initiales recognoscere", "Вычитать тексты онбординга", "审校新手引导文案"],
  onboardingNext: ["Ler com o time de suporte", "Read it with the support team", "Leer con el equipo de soporte", "Relire avec l’équipe support", "Leggerli con il supporto", "Cum turma auxilii legere", "Прочитать с поддержкой", "和支持团队一起过一遍"],
  monitor: ["Configurar monitoramento", "Set up monitoring", "Configurar monitoreo", "Configurer la supervision", "Configurare il monitoraggio", "Custodiam instruere", "Настроить мониторинг", "配置监控"],
  post: ["Escrever post de lançamento", "Write the launch post", "Escribir el post de lanzamiento", "Écrire l’article de lancement", "Scrivere il post di lancio", "Nuntium editionis scribere", "Написать пост о запуске", "撰写发布文章"],
  postNext: ["Primeiro rascunho até o almoço", "First draft by lunch", "Primer borrador antes de comer", "Premier jet avant midi", "Prima bozza entro pranzo", "Primum exemplar ante prandium", "Черновик до обеда", "午饭前完成初稿"],
  fotos: ["Trocar fotos da página inicial", "Replace homepage photos", "Cambiar fotos de la portada", "Changer les photos de l’accueil", "Cambiare le foto della home", "Imagines paginae primae mutare", "Заменить фото на главной", "更换首页照片"],
  newsletter: ["Ideia: newsletter mensal", "Idea: monthly newsletter", "Idea: newsletter mensual", "Idée : newsletter mensuelle", "Idea: newsletter mensile", "Notio: epistula menstrua", "Идея: ежемесячная рассылка", "想法：每月通讯"],
  capitulo: ["Ler capítulo sobre métodos mistos", "Read the mixed-methods chapter", "Leer el capítulo de métodos mixtos", "Lire le chapitre sur les méthodes mixtes", "Leggere il capitolo sui metodi misti", "Caput de methodis mixtis legere", "Прочитать главу о смешанных методах", "阅读混合方法一章"],
  capituloNext: ["Fichar seções 2 e 3", "Take notes on sections 2 and 3", "Resumir las secciones 2 y 3", "Ficher les sections 2 et 3", "Schedare le sezioni 2 e 3", "Sectiones 2 et 3 excerpere", "Законспектировать разделы 2 и 3", "摘录第 2、3 节"],
  autora: ["Autora fictícia", "Fictional author", "Autora ficticia", "Autrice fictive", "Autrice immaginaria", "Auctrix ficta", "Вымышленный автор", "虚构作者"],
  reuniao: ["Reunião de orientação", "Supervision meeting", "Reunión de tutoría", "Réunion d’encadrement", "Incontro con la relatrice", "Colloquium cum magistra", "Встреча с руководителем", "导师会议"],
  orientadora: ["Orientadora", "Supervisor", "Directora", "Directrice", "Relatrice", "Magistra", "Руководитель", "导师"],
  reuniaoNext: ["Levar sumário revisado", "Bring the revised outline", "Llevar el índice revisado", "Apporter le plan révisé", "Portare l’indice rivisto", "Indicem recognitum afferre", "Принести исправленный план", "带上修订后的提纲"],
  regar: ["Regar as mudas", "Water the seedlings", "Regar los plantines", "Arroser les semis", "Annaffiare le piantine", "Plantas rigare", "Полить рассаду", "给幼苗浇水"],
  adubo: ["Comprar adubo orgânico", "Buy organic fertilizer", "Comprar abono orgánico", "Acheter de l’engrais bio", "Comprare concime organico", "Stercus emere", "Купить удобрение", "购买有机肥"],
  exame: ["Marcar exame de rotina", "Book a routine checkup", "Pedir un chequeo de rutina", "Prendre rendez-vous pour un bilan", "Prenotare un controllo", "Inspectionem solitam constituere", "Записаться на осмотр", "预约例行体检"],
  assistant: ["Assistente de código", "Coding assistant", "Asistente de código", "Assistant de code", "Assistente di codice", "Adiutor codicis", "Помощник по коду", "编程助手"],
  studyBot: ["Bot de estudos", "Study bot", "Bot de estudios", "Bot d’études", "Bot di studio", "Automaton studiorum", "Учебный бот", "学习机器人"],
  log1: [
    "Esquema de **estúdios** e **salas** pronto. Falta resolver horários recorrentes; proposta em `docs/horarios.md`.",
    "**Studios** and **rooms** schema done. Recurring time slots are still open; proposal in `docs/slots.md`.",
    "Esquema de **estudios** y **salas** listo. Faltan los horarios recurrentes; propuesta en `docs/horarios.md`.",
    "Schéma des **studios** et des **salles** prêt. Reste les créneaux récurrents ; proposition dans `docs/creneaux.md`.",
    "Schema di **studi** e **sale** pronto. Mancano gli orari ricorrenti; proposta in `docs/orari.md`.",
    "Forma **officinarum** et **conclavium** parata. Horae iteratae restant; propositio in `docs/horae.md`.",
    "Схема **студий** и **залов** готова. Остались повторяющиеся слоты; предложение в `docs/slots.md`.",
    "**工作室**和**房间**的数据结构已完成。周期时段尚未解决；方案见 `docs/slots.md`。",
  ],
  log2: [
    "Semana: modelagem avançou, API segue bloqueada pelo esquema. Risco no prazo do checkout.",
    "This week: modeling moved forward, the API is still blocked by the schema. Checkout deadline at risk.",
    "Semana: el modelado avanzó, la API sigue bloqueada por el esquema. Riesgo en el plazo del pago.",
    "Semaine : la modélisation avance, l’API reste bloquée par le schéma. Risque sur l’échéance du paiement.",
    "Settimana: la modellazione è avanzata, l’API resta bloccata dallo schema. Rischio sulla scadenza del checkout.",
    "Hebdomas: descriptio processit, API a forma adhuc impeditur. Terminus solutionis in periculo.",
    "Неделя: моделирование продвинулось, API всё ещё ждёт схему. Срок экрана оплаты под угрозой.",
    "本周：建模有进展，API 仍被数据结构卡住。结账页面的截止日期有风险。",
  ],
  proposalNext: ["Validar o fluxo com dois estúdios piloto", "Validate the flow with two pilot studios", "Validar el flujo con dos estudios piloto", "Valider le parcours avec deux studios pilotes", "Validare il flusso con due studi pilota", "Iter cum duabus officinis probare", "Проверить сценарий с двумя пилотными студиями", "与两家试点工作室验证流程"],
};

// What the README screenshot types into the capture box, per language.
export const CAPTURE_EXAMPLE = {
  pt: "Revisar contrato amanhã #Atlas @Bruno ! +pedir minuta",
  en: "Review contract tomorrow #Atlas @Bruno ! +ask for a draft",
  es: "Revisar contrato mañana #Atlas @Bruno ! +pedir borrador",
  fr: "Relire le contrat demain #Atlas @Bruno ! +appeler Ana",
  it: "Rivedere contratto domani #Atlas @Bruno ! +chiamare Ana",
  la: "Pactum relegere cras #Atlas @Bruno ! +exemplar petere",
  ru: "Проверить договор завтра #Atlas @Bruno ! +позвонить Ане",
  zh: "明天 审查合同 #Atlas @Bruno ! +索取草稿",
};

/**
 * @param {(route: string, body?: any, token?: string) => Promise<any>} post
 *   Sends a POST to /api/v1/<route> as the owner, or as an agent when token is set.
 * @param {string} lang interface language of the texts (default "pt").
 */
export async function seedDemo(post, lang = "pt") {
  const col = Math.max(0, CODES.indexOf(lang));
  const t = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[col]]));

  const day = localDay();
  const make = (type, data) => post("changes", { type, data });

  const produto = await make("space", { title: t.produto, color: "#3d7d63", summary: t.produtoSummary });
  const estudos = await make("space", { title: t.estudos, color: "#7a5ba6" });
  const casa = await make("space", { title: t.casa, color: "#c98a2b" });

  const orion = await make("project", {
    parent: produto.id,
    title: "Orion",
    template: "Software",
    summary: t.orionSummary,
  });
  const pagamentos = await make("project", { parent: orion.id, title: t.pagamentos, template: "Software" });
  const atlas = await make("project", { parent: produto.id, title: "Atlas", template: "Software", summary: t.atlasSummary });
  const dissertacao = await make("project", { parent: estudos.id, title: t.dissertacao, template: "Pesquisa" });
  const horta = await make("project", { parent: casa.id, title: t.horta, template: "Orientações" });
  const saude = await make("project", { parent: casa.id, title: t.saude, private: true });

  const backlog = await make("collection", {
    parent: orion.id,
    title: t.backlog,
    fields: [
      { name: t.area, type: "seleção", options: ["Front", "Back", t.dados] },
      { name: t.estimativa, type: "número" },
      { name: t.revisado, type: "checkbox" },
    ],
  });
  const leituras = await make("collection", {
    parent: dissertacao.id,
    title: t.leituras,
    fields: [
      { name: t.autor, type: "texto" },
      { name: t.ano, type: "número" },
      { name: "Link", type: "URL" },
    ],
  });

  const task = (data) => make("task", { status: "A fazer", ...data });
  const modelar = await task({
    parent: orion.id, collection: backlog.id, title: t.modelar, status: "Em andamento",
    owner: "Ana", next: t.modelarNext, due: day, priority: day,
    extra: { [t.area]: t.dados, [t.estimativa]: 5 },
    checklist: [
      { text: t.check1, done: true },
      { text: t.check2, done: true },
      { text: t.check3, done: false },
    ],
  });
  const api = await task({
    parent: orion.id, collection: backlog.id, title: t.api, status: "Bloqueado",
    owner: "Bruno", next: t.apiNext, due: shift(day, 3), extra: { [t.area]: "Back", [t.estimativa]: 8 },
  });
  const checkout = await task({
    parent: pagamentos.id, collection: backlog.id, title: t.checkout, owner: "Carla",
    next: t.checkoutNext, due: shift(day, 6), extra: { [t.area]: "Front", [t.estimativa]: 3 },
  });
  const pix = await task({
    parent: pagamentos.id, collection: backlog.id, title: t.pix, status: "Aguardando",
    owner: t.banco, next: t.pixNext, follow: day, extra: { [t.area]: "Back" },
  });
  const beta = await task({ parent: orion.id, collection: backlog.id, title: t.beta, due: shift(day, 21), next: t.betaNext });
  await task({ parent: orion.id, collection: backlog.id, title: t.onboarding, status: "Em revisão", owner: "Ana", next: t.onboardingNext, extra: { [t.area]: "Front", [t.revisado]: false } });
  await task({ parent: orion.id, collection: backlog.id, title: t.monitor, status: "Concluído", owner: "Bruno", extra: { [t.area]: "Back", [t.revisado]: true } });
  const anuncio = await task({ parent: atlas.id, title: t.post, status: "Em andamento", next: t.postNext, due: shift(day, 1), priority: day });
  await task({ parent: atlas.id, title: t.fotos, due: shift(day, -2), owner: "Carla" });
  await task({ parent: atlas.id, title: t.newsletter, inbox: true });
  await task({ parent: dissertacao.id, collection: leituras.id, title: t.capitulo, status: "Em andamento", next: t.capituloNext, due: shift(day, 2), extra: { [t.autor]: t.autora, [t.ano]: 2021 } });
  await task({ parent: dissertacao.id, title: t.reuniao, due: shift(day, 4), owner: t.orientadora, follow: shift(day, 2), next: t.reuniaoNext });
  await task({ parent: horta.id, title: t.regar, due: day, repeat: { mode: "calendar", frequency: "daily", interval: 2 } });
  await task({ parent: horta.id, title: t.adubo, inbox: true });
  await task({ parent: saude.id, title: t.exame, due: shift(day, 5) });

  await make("link", { parent: api.id, target: modelar.id, relation: "depende de" });
  await make("link", { parent: checkout.id, target: api.id, relation: "depende de" });
  await make("link", { parent: beta.id, target: checkout.id, relation: "depende de" });
  await make("link", { parent: beta.id, target: pix.id, relation: "depende de" });
  await make("link", { parent: modelar.id, target: api.id, relation: "gera" });
  // Uma ligação entre projetos, para o mapa do Space e o geral.
  await make("link", { parent: anuncio.id, target: beta.id, relation: "depende de" });

  const at = (h) => new Date(Date.parse(day + "T" + h + ":00-03:00")).toISOString();
  await make("block", { parent: modelar.id, start: at("09:00"), end: at("11:00") });
  await make("block", { parent: modelar.id, start: at("14:00"), end: at("15:30") });

  const assistant = await post("agents/new", {
    name: t.assistant,
    grants: { [produto.id]: ["read", "suggest", "log"] },
  });
  const studyBot = await post("agents/new", { name: t.studyBot, grants: { [estudos.id]: ["read", "suggest"] } });

  await post("log", { parent: modelar.id, text: t.log1 }, assistant.token);
  await post("log", { parent: orion.id, text: t.log2 }, assistant.token);
  const proposal = await post(
    "propose",
    { type: "task", id: checkout.id, version: 1, data: { next: t.proposalNext } },
    assistant.token,
  );

  return { day, produto, estudos, casa, orion, pagamentos, atlas, dissertacao, horta, saude, backlog, leituras, modelar, api, checkout, pix, beta, assistant, studyBot, proposal };
}
