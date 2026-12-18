import pkg from "./package.json" with { type: "json" };

// Folds accents and case so "Saúde", "saude" and " SAÚDE " compare equal.
export const fold = (s = "") =>
  String(s).normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

const list = (v) => String(v).split(",").map(fold).filter(Boolean);

function fromEnv(env = process.env) {
  return {
    owner: env.OWNER_NAME?.trim() || "Proprietário",
    timezone: env.PLANNER_TZ?.trim() || "America/Sao_Paulo",
    privateAreas: list(env.PRIVATE_AREAS ?? "Saúde"),
    version: pkg.version,
  };
}

export const config = fromEnv();

// Tests and embedders can override values without touching process.env.
export function configure(overrides = {}) {
  Object.assign(config, fromEnv(), overrides);
  if (overrides.privateAreas)
    config.privateAreas = overrides.privateAreas.map(fold).filter(Boolean);
  return config;
}

export const isPrivateTitle = (title) =>
  config.privateAreas.includes(fold(title));
