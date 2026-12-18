import { test, expect } from "vitest";
import { parseCapture, describeDay } from "./capture.mjs";
import { parseCsv, guessField, guessStatus, toDate, toFieldValue } from "./csv.mjs";

const today = "2026-12-17"; // quinta-feira
const projects = [
  { id: "p1", title: "Orion" },
  { id: "p2", title: "Casa Nova" },
  { id: "p3", title: "Orionte" },
];
const due = (text) => parseCapture(text, { today, projects }).due;

test("datas em português", () => {
  expect(due("Ligar hoje")).toBe("2026-12-17");
  expect(due("Ligar amanhã")).toBe("2026-12-18");
  expect(due("Comprar pão depois de amanhã")).toBe("2026-12-19");
  expect(due("Reunião sexta")).toBe("2026-12-18");
  expect(due("Pagar conta na quinta-feira")).toBe("2026-12-24");
  expect(due("Treino próxima segunda")).toBe("2026-12-21");
  expect(due("Planejar semana que vem")).toBe("2026-12-21");
  expect(due("Entregar relatório dia 20")).toBe("2026-12-20");
  expect(due("Entregar dia 10")).toBe("2027-01-10");
  expect(due("Prova 05/01")).toBe("2027-01-05");
  expect(due("Prova 20/12/2027")).toBe("2027-12-20");
  expect(due("Ligar em 3 dias")).toBe("2026-12-20");
  expect(due("Retomar daqui a 2 semanas")).toBe("2026-12-31");
  expect(due("Fechar balanço até o fim do mês")).toBe("2026-12-31");
  expect(due("Publicar 2027-02-01")).toBe("2027-02-01");
  expect(due("Sem data nenhuma")).toBeUndefined();
  expect(due("Data inválida 31/02")).toBeUndefined();
  expect(
    parseCapture("Renovar em 1 mês", { today: "2027-01-31" }).due,
  ).toBe("2027-02-28");
});

test("projeto, responsável, prioridade e próxima ação", () => {
  const r = parseCapture("Revisar coleta amanhã #Orion @Ana ! +ligar para a equipe", {
    today,
    projects,
  });
  expect(r).toMatchObject({
    title: "Revisar coleta",
    due: "2026-12-18",
    project: { id: "p1" },
    owner: "Ana",
    priority: true,
    next: "ligar para a equipe",
  });
  expect(r.tokens.map((t) => t.kind).sort()).toEqual(
    ["due", "next", "owner", "priority", "project"].sort(),
  );
  expect(parseCapture('Pintar #"Casa Nova" @"Bruno Lima"', { today, projects })).toMatchObject({
    title: "Pintar",
    project: { id: "p2" },
    owner: "Bruno Lima",
  });
  const ambiguous = parseCapture("Ver #ori", { today, projects });
  expect(ambiguous.project).toBeUndefined();
  expect(ambiguous.candidates).toHaveLength(2);
  expect(parseCapture("Relatório de sexta", { today }).title).toBe("Relatório");
  expect(parseCapture("Ler dia 20", { today, ignore: ["due"] })).toMatchObject({
    title: "Ler dia 20",
    due: undefined,
  });
  expect(parseCapture("Olá! Tudo bem", { today }).priority).toBe(false);
  expect(describeDay("2026-12-18", today)).toBe("amanhã");
});

test("CSV com aspas, ponto e vírgula e BOM", () => {
  const csv = '﻿Nome;Status;Data\r\n"Revisar ""capítulo""; parte 2";Done;December 4, 2026\n\nComprar;In progress;04/01/2027\n';
  const { header, rows } = parseCsv(csv);
  expect(header).toEqual(["Nome", "Status", "Data"]);
  expect(rows).toEqual([
    ['Revisar "capítulo"; parte 2', "Done", "December 4, 2026"],
    ["Comprar", "In progress", "04/01/2027"],
  ]);
  expect(guessField("Nome")).toBe("title");
  expect(guessField("Assignee")).toBe("owner");
  expect(guessField("Estimativa", [{ name: "Estimativa", type: "número" }])).toBe("extra.Estimativa");
  expect(guessStatus("Done")).toBe("Concluído");
  expect(guessStatus("in progress")).toBe("Em andamento");
  expect(guessStatus("???")).toBe("");
  expect(toDate("December 4, 2026")).toBe("2026-12-04");
  expect(toDate("04/01/2027")).toBe("2027-01-04");
  expect(toDate("4 de janeiro de 2027")).toBe("2027-01-04");
  expect(toDate("2027-01-04 10:30")).toBe("2027-01-04");
  expect(toFieldValue({ type: "número" }, "1.234,5")).toBe(1234.5);
  expect(toFieldValue({ type: "checkbox" }, "Yes")).toBe(true);
  expect(toFieldValue({ type: "seleção", options: ["Front", "Back"] }, "back")).toBe("Back");
  expect(toFieldValue({ type: "URL" }, "javascript:alert(1)")).toBeUndefined();
});

test("datas nas outras línguas da interface", () => {
  const d = (lang, text) => parseCapture(text, { today, lang, projects }).due;
  const cases = {
    en: [["Call tomorrow", "2026-12-18"], ["Exam 01/05", "2027-01-05"], ["Plan next week", "2026-12-21"], ["Ship in 2 weeks", "2026-12-31"], ["Pay on the 20th", "2026-12-20"]],
    es: [["Llamar pasado mañana", "2026-12-19"], ["Pagar el viernes", "2026-12-18"], ["Entregar en 3 días", "2026-12-20"], ["Examen 05/01", "2027-01-05"]],
    fr: [["Appeler après-demain", "2026-12-19"], ["Rendre vendredi prochain", "2026-12-18"], ["Relire dans 3 jours", "2026-12-20"], ["Payer le 20", "2026-12-20"]],
    it: [["Chiamare dopodomani", "2026-12-19"], ["Consegnare venerdì", "2026-12-18"], ["Rivedere tra 3 giorni", "2026-12-20"], ["Chiudere entro fine mese", "2026-12-31"]],
    la: [["Scribere cras", "2026-12-18"], ["Legere die Veneris", "2026-12-18"], ["Redire post 3 dies", "2026-12-20"], ["Solvere perendie", "2026-12-19"]],
    ru: [["Позвонить завтра", "2026-12-18"], ["Сдать в пятницу", "2026-12-18"], ["Проверить через 3 дня", "2026-12-20"], ["Оплатить 20 числа", "2026-12-20"]],
    zh: [["明天 打电话", "2026-12-18"], ["周五 交报告", "2026-12-18"], ["3天后 复查", "2026-12-20"], ["12月25日 聚会", "2026-12-25"]],
  };
  for (const [lang, list] of Object.entries(cases))
    for (const [text, expected] of list) expect(d(lang, text), lang + ": " + text).toBe(expected);
  expect(parseCapture("Review contract tomorrow #Orion @Bruno ! +ask for a draft", { today, lang: "en", projects })).toMatchObject({
    title: "Review contract",
    due: "2026-12-18",
    project: { id: "p1" },
    owner: "Bruno",
    priority: true,
    next: "ask for a draft",
  });
  expect(d("en", "Ligar amanhã")).toBeUndefined();
  expect(describeDay("2026-12-18", today, "fr")).toBe("demain");
});
