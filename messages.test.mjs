import { test, expect } from "vitest";
import { MESSAGES } from "./messages.mjs";
import { CODES, LANGS, formatDate, plural } from "./locale.mjs";
import { readFileSync, readdirSync } from "node:fs";
const INDIRECT = [
  // statuses.json
  ...JSON.parse(readFileSync("statuses.json", "utf8")),
  // screens / places
  "Hoje", "Próximos dias", "Entrada", "Na mão de quem?", "Revisão", "Mapa", "Visão geral", "Sugestões", "Histórico", "Agentes",
  // blocks and templates
  "Tabela", "Quadro", "Calendário", "Grafo", "Resumo", "Próximos passos", "Software", "Pesquisa", "Orientações",
  // field types and relations
  "texto", "número", "data", "seleção", "checkbox", "URL", "depende de", "gera", "substitui",
  // event actions written by the server
  "alterou", "criou", "desfez", "registrou avanço", "concluiu a revisão", "criou agente", "criou calendário",
  "desfez importação", "importou", "rejeitou", "revogou agente", "revogou calendário", "sugeriu",
  // themes and dialog titles
  "automático", "claro", "escuro",
  "Novo Space", "Editar Space", "Novo projeto", "Editar projeto", "Nova coleção", "Editar coleção", "Nova ficha", "Editar ficha",
  "Novo bloco de trabalho", "Editar bloco de trabalho", "Nova relação", "Editar relação", "Nova visualização", "Editar visualização",
  "Nova captura", "Editar captura", "Editar", "Proprietário",
  // review steps
  "Esvaziar a Entrada", "Decida o destino de cada captura: organize, defina a próxima ação ou arquive.",
  "Projetos sem próxima ação", "Todo projeto aberto precisa de um passo concreto. Defina um ou arquive o projeto.",
  "Fichas paradas", "Sem alteração nem avanço registrado no período. Ainda fazem sentido?",
  "Cobranças vencidas", "Coisas na mão de outra pessoa que já deveriam ter voltado.",
  "Prazos atrasados", "Renegocie, conclua ou ajuste o prazo.",
  "Próximos 7 dias", "O que vence nesta semana. Agende blocos de trabalho para o que importa.",
  "Bloqueios e impacto", "Fichas bloqueadas e tudo o que depende delas.",
  // keyboard shortcut descriptions (palette.tsx SHORTCUTS)
  "Abrir a paleta de comandos", "Próxima / anterior ficha da lista", "Abrir a ficha em foco", "Concluir a ficha em foco",
  "Mudar o status da ficha em foco", "Alternar prioridade de hoje", "Ir para Hoje", "Ir para Entrada", "Ir para Próximos dias",
  "Ir para Revisão semanal", "Ir para Mapa", "Ir para Sugestões", "Mostrar esta ajuda",
  // server error messages (lib.tsx translates body.error)
  "A mudança separaria fichas de suas coleções", "Aguarde um minuto", "Ative a repetição em uma ficha aberta.", "Ciclo na hierarquia",
  "Coleção fixa", "Coleção incompatível", "Confira nomes e opções", "Confira o horário final", "Defina o primeiro prazo para repetir.",
  "Entre novamente", "Escolha outro nome", "Falha interna", "Há registros vinculados. Remova os vínculos antes de arquivar.",
  "Intervalo inválido", "JSON inválido", "Limite de três prioridades por dia", "Mantenha o projeto no mesmo Space",
  "O destino foi arquivado", "O fim da repetição não pode vir antes do prazo.", "O registro mudou. Atualize e revise a alteração.",
  "Operação não permitida", "Registro indisponível", "Relação inválida", "Token inválido",
];
function sourceKeys(dir = ".") {
  const keys = new Set();
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsx") || f === "i18n.ts")) {
    const src = readFileSync(dir + "/" + f, "utf8");
    for (const m of src.matchAll(/\b(?:tr|tj)\(\s*"((?:[^"\\]|\\.)*)"/g)) keys.add(JSON.parse('"' + m[1] + '"'));
  }
  return keys;
}
const allKeys = () => [...new Set([...sourceKeys(), ...INDIRECT])];

const placeholders = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();

test("every interface text has all languages, same placeholders and plural forms", () => {
  expect(LANGS.map((l) => l.code)).toEqual(["pt", "en", "es", "fr", "it", "la", "ru", "zh"]);
  const keys = MESSAGES.map((r) => r[0]);
  expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  for (const row of MESSAGES) {
    expect(row, row[0]).toHaveLength(CODES.length);
    for (const cell of row) {
      expect(cell.trim(), row[0]).not.toBe("");
      expect(placeholders(cell), row[0] + " → " + cell).toBe(placeholders(row[0]));
    }
    if (row[0].includes("|")) {
      const forms = Object.fromEntries(CODES.map((c, i) => [c, row[i].split("|").length]));
      expect(forms, row[0]).toEqual({ pt: 2, en: 2, es: 2, fr: 2, it: 2, la: 2, ru: 3, zh: 1 });
    }
  }
});

test("every key used in the code has a row, and no row is orphaned", () => {
  const need = allKeys();
  const have = new Set(MESSAGES.map((r) => r[0]));
  expect(need.filter((k) => !have.has(k))).toEqual([]);
  expect([...have].filter((k) => !need.includes(k))).toEqual([]);
});

test("dates and plurals per language", () => {
  const day = new Date("2026-12-18T12:00:00Z");
  const long = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  expect(formatDate("la", day, long)).toBe("dies Veneris, 18 Decembris");
  expect(formatDate("la", day, { day: "2-digit", month: "short", timeZone: "UTC" })).toBe("18 Dec.");
  expect(formatDate("fr", day, long)).toBe("vendredi 18 décembre");
  expect(formatDate("pt", day, long)).toBe("sexta-feira, 18 de dezembro");
  expect(plural("ru", 1, "a|b|c")).toBe("a");
  expect(plural("ru", 3, "a|b|c")).toBe("b");
  expect(plural("ru", 5, "a|b|c")).toBe("c");
  expect(plural("pt", 0, "um|vários")).toBe("vários");
  expect(plural("zh", 5, "只有一个")).toBe("只有一个");
});
