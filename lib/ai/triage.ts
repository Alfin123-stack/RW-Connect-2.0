import "server-only";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "../supabase/admin";
import { isAiConfigured } from "./config";
import { consumeAi, aiErrorMessage } from "./guard";
import { chatJson } from "./provider";
import { TRIAGE_SYSTEM, TriageSchema, triageUser } from "./prompts";
import { detectPII, hasProfanity, sanitizeForPrompt } from "./redact";

export interface TriageResult {
  summary: string;
  category: string | null;
  urgency: string | null;
  flags: string[];
}

/**
 * Analisis satu aspirasi dan simpan sarannya. `db` adalah client yang berhak menulis
 * (service-role untuk latar belakang, client pengurus untuk analisis manual).
 * Hanya SARAN: tidak mengubah kategori/status/tanggapan.
 */
export async function runTriage(db: SupabaseClient, aspirationId: string): Promise<TriageResult> {
  const { data: row, error } = await db
    .from("aspirations")
    .select("id, title, content, category")
    .eq("id", aspirationId)
    .single();
  if (error || !row) throw new Error("Aspirasi tidak ditemukan");

  const out = await chatJson(TriageSchema, {
    system: TRIAGE_SYSTEM,
    user: triageUser(sanitizeForPrompt(row.title, 150), sanitizeForPrompt(row.content, 1600), row.category),
    maxTokens: 350,
  });

  // Jaring pengaman deterministik, tidak bergantung pada AI
  const flags = new Set<string>(out.flags);
  const text = `${row.title}\n${row.content}`;
  if (detectPII(text).length) flags.add("data_pribadi");
  if (hasProfanity(text)) flags.add("kasar");

  const result: TriageResult = {
    summary: out.summary,
    category: out.category,
    urgency: out.urgency,
    flags: [...flags],
  };

  const { error: upErr } = await db
    .from("aspirations")
    .update({
      ai_summary: result.summary || null,
      ai_category: result.category,
      ai_urgency: result.urgency,
      ai_flags: result.flags,
      ai_processed_at: new Date().toISOString(),
    })
    .eq("id", aspirationId);
  if (upErr) throw new Error(upErr.message);

  return result;
}

/**
 * Jadwalkan analisis otomatis SETELAH respons terkirim. Bila AI/kunci layanan belum
 * dikonfigurasi, kuota habis, atau gagal, aspirasi tetap tersimpan normal.
 * `userClient` dipakai hanya untuk memeriksa & mencatat kuota (sebelum after()).
 */
export async function scheduleTriage(userClient: SupabaseClient, aspirationId: string): Promise<void> {
  if (!isAiConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const gate = await consumeAi(userClient, "triage");
  if (!gate.ok) return;
  try {
    after(async () => {
      try {
        await runTriage(createAdminClient(), aspirationId);
      } catch (err) {
        console.error("[ai] triage gagal:", aiErrorMessage(err), err instanceof Error ? err.message : "");
      }
    });
  } catch {
    // di luar konteks request — dilewati
  }
}
