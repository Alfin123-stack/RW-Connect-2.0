import "server-only";
/**
 * Konfigurasi AI dari environment. Semua penyedia memakai format "OpenAI-compatible
 * chat completions", jadi berganti penyedia cukup mengubah variabel environment.
 */
type AiProviderName = "groq" | "cerebras" | "openrouter" | "custom";

const PRESETS: Record<Exclude<AiProviderName, "custom">, { baseUrl: string; model: string }> = {
  groq: { baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" },
  cerebras: { baseUrl: "https://api.cerebras.ai/v1", model: "llama-3.3-70b" },
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free" },
};

function toInt(v: string | undefined, fallback: number, min = 1): number {
  const n = parseInt(v ?? "", 10);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

export function getAiConfig() {
  const raw = (process.env.AI_PROVIDER ?? "groq").toLowerCase();
  const provider: AiProviderName = raw in PRESETS ? (raw as AiProviderName) : "custom";
  const preset = provider === "custom" ? undefined : PRESETS[provider];
  return {
    provider,
    apiKey: process.env.AI_API_KEY ?? "",
    baseUrl: (process.env.AI_BASE_URL || preset?.baseUrl || "").replace(/\/+$/, ""),
    model: process.env.AI_MODEL || preset?.model || "",
    timeoutMs: toInt(process.env.AI_TIMEOUT_MS, 25_000, 1000),
    /** Batas pemakaian SEMUA fitur & pengguna per hari (melindungi kuota API gratis). */
    globalDailyLimit: toInt(process.env.AI_DAILY_LIMIT, 300),
    /** Pengali batas per pengguna (1 = bawaan). */
    userLimitFactor: toInt(process.env.AI_USER_LIMIT_FACTOR, 1),
  };
}

export function isAiConfigured(): boolean {
  const c = getAiConfig();
  return Boolean(c.apiKey && c.baseUrl && c.model);
}

export type AiFeature =
  | "triage"
  | "triage_manual"
  | "precheck"
  | "draft_response"
  | "draft_announcement"
  | "report"
  | "ask";

/** Batas per pengguna per hari untuk tiap fitur. */
export const FEATURE_LIMITS: Record<AiFeature, number> = {
  triage: 40,
  triage_manual: 60,
  precheck: 40,
  draft_response: 40,
  draft_announcement: 30,
  report: 15,
  ask: 25,
};
