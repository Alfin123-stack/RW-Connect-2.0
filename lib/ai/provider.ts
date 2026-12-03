import "server-only";
import type { ZodType } from "zod";
import { getAiConfig, isAiConfigured } from "./config";

export type AiErrorCode = "not_configured" | "timeout" | "network" | "http" | "bad_output";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export interface ChatOptions {
  system: string;
  user: string;
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Model "gpt-oss" berpikir dulu; token berpikir ikut menghabiskan batas jawaban, jadi dibuat singkat + diberi ruang. */
const isReasoningModel = (model: string) => /gpt-oss/i.test(model);

async function callOnce(opts: ChatOptions, useJsonMode: boolean, withReasoning = true): Promise<string> {
  const cfg = getAiConfig();
  const reasoning = withReasoning && isReasoningModel(cfg.model);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: opts.temperature ?? 0.2,
        max_tokens: (opts.maxTokens ?? 700) + (reasoning ? 400 : 0),
        ...(reasoning ? { reasoning_effort: "low" } : {}),
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
        ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: ctrl.signal,
    });

    if (!res.ok) {
      // Detail ini hanya untuk log server (terminal / log hosting), tidak ditampilkan ke warga.
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      console.error(`[AI] Penyedia membalas ${res.status} (model: ${cfg.model}, alamat: ${cfg.baseUrl}): ${detail}`);
      throw new AiError("http", `Penyedia AI membalas ${res.status}`, res.status);
    }
    const body = (await res.json()) as {
      choices?: { message?: { content?: string | null } }[];
    };
    const text = body.choices?.[0]?.message?.content;
    if (!text || !text.trim()) throw new AiError("bad_output", "Balasan AI kosong");
    return text;
  } catch (err) {
    if (err instanceof AiError) throw err;
    if ((err as Error)?.name === "AbortError") throw new AiError("timeout", "AI terlalu lama merespons");
    throw new AiError("network", "Tidak bisa menghubungi penyedia AI");
  } finally {
    clearTimeout(timer);
  }
}

/** Satu panggilan chat; mencoba ulang sekali untuk 429/5xx/jaringan, dan tanpa JSON-mode bila ditolak (400). */
export async function chat(opts: ChatOptions): Promise<string> {
  if (!isAiConfigured()) throw new AiError("not_configured", "AI belum dikonfigurasi");

  let useJson = !!opts.json;
  let useReasoning = true;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await callOnce(opts, useJson, useReasoning);
    } catch (err) {
      lastErr = err;
      if (!(err instanceof AiError)) throw err;
      if (err.code === "http" && err.status === 400 && (useJson || useReasoning)) {
        // model/penyedia tidak mendukung response_format atau reasoning_effort → coba tanpa keduanya
        useJson = false;
        useReasoning = false;
        continue;
      }
      const retryable =
        err.code === "network" || err.code === "timeout" || (err.code === "http" && (err.status === 429 || (err.status ?? 0) >= 500));
      if (!retryable || attempt === 1) throw err;
      await sleep(800);
    }
  }
  throw lastErr;
}

/** Ambil objek JSON dari balasan model (toleran terhadap ```json ... ``` atau teks tambahan). */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // lanjut
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {
      // lanjut
    }
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      // jatuh ke error di bawah
    }
  }
  throw new AiError("bad_output", "Balasan AI bukan JSON yang valid");
}

/** Panggil model dan validasi hasilnya dengan skema Zod (keluaran AI tidak pernah dipercaya mentah). */
export async function chatJson<T>(schema: ZodType<T>, opts: Omit<ChatOptions, "json">): Promise<T> {
  const text = await chat({ ...opts, json: true });
  const parsed = schema.safeParse(extractJson(text));
  if (!parsed.success) throw new AiError("bad_output", "Format balasan AI tidak sesuai");
  return parsed.data;
}
