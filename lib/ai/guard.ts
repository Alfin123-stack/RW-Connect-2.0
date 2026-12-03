import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FEATURE_LIMITS, getAiConfig, isAiConfigured, type AiFeature } from "./config";
import { AiError } from "./provider";

export type Consume = { ok: true } | { ok: false; error: string };

/**
 * Cek konfigurasi + sakelar + batas harian, lalu catat pemakaian (atomik di database).
 * Pesan galat dibuat ramah karena langsung ditampilkan ke pengguna.
 */
export async function consumeAi(supabase: SupabaseClient, feature: AiFeature): Promise<Consume> {
  if (!isAiConfigured()) {
    return { ok: false, error: "Fitur AI belum dipasang. Hubungi pengelola aplikasi." };
  }
  const cfg = getAiConfig();
  const { data, error } = await supabase.rpc("ai_try_consume", {
    p_feature: feature,
    p_user_limit: FEATURE_LIMITS[feature] * cfg.userLimitFactor,
    p_global_limit: cfg.globalDailyLimit,
  });
  if (error) {
    // migration 010 belum dijalankan, dsb.
    return { ok: false, error: "Fitur AI belum siap dipakai. Hubungi pengelola aplikasi." };
  }
  switch (data) {
    case "ok":
      return { ok: true };
    case "disabled":
      return { ok: false, error: "Admin sedang mematikan fitur AI." };
    case "user_limit":
      return { ok: false, error: "Jatah AI-mu hari ini sudah habis. Coba lagi besok." };
    case "global_limit":
      return { ok: false, error: "Jatah AI untuk seluruh RW hari ini sudah habis. Coba lagi besok." };
    default:
      return { ok: false, error: "Akunmu tidak bisa memakai fitur AI." };
  }
}

/** Pesan ramah untuk galat penyedia AI. */
export function aiErrorMessage(err: unknown): string {
  if (err instanceof AiError) {
    switch (err.code) {
      case "timeout":
        return "AI terlalu lama menjawab. Coba lagi.";
      case "http":
        if (err.status === 429) return "Layanan AI sedang ramai. Coba lagi beberapa menit lagi.";
        if (err.status === 401 || err.status === 403 || err.status === 404) {
          return "Fitur AI belum diatur dengan benar. Hubungi pengelola aplikasi.";
        }
        return "Layanan AI sedang bermasalah. Coba lagi nanti.";
      case "bad_output":
        return "AI memberi jawaban yang tidak bisa dipakai. Coba lagi.";
      case "not_configured":
        return "Fitur AI belum dipasang. Hubungi pengelola aplikasi.";
      default:
        return "Tidak bisa menghubungi layanan AI. Coba lagi nanti.";
    }
  }
  return "Terjadi kesalahan pada fitur AI.";
}
