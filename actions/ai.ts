"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff, requireUser } from "../lib/auth";
import { dbError } from "../lib/db-error";
import { isUuid } from "../lib/validators";
import { getAiConfig, isAiConfigured } from "../lib/ai/config";
import { aiErrorMessage, consumeAi } from "../lib/ai/guard";
import { chatJson } from "../lib/ai/provider";
import {
  ASK_SYSTEM,
  AskSchema,
  DRAFT_ANNOUNCEMENT_SYSTEM,
  DRAFT_RESPONSE_SYSTEM,
  DraftAnnouncementSchema,
  DraftResponseSchema,
  PRECHECK_SYSTEM,
  PrecheckSchema,
  REPORT_SYSTEM,
  ReportSummarySchema,
  askUser,
  draftAnnouncementUser,
  draftResponseUser,
  precheckUser,
  reportUser,
} from "../lib/ai/prompts";
import { detectPII, hasProfanity, sanitizeForPrompt } from "../lib/ai/redact";
import { runTriage, type TriageResult } from "../lib/ai/triage";
import { getReportSummary } from "./reports";
import { announcementDetails, eventDetails, fmtDate, score, tokenize, wibMonth } from "../lib/ai/ask-search";
import { normalizeRT } from "../utils";
import type { AspirationCategory } from "../types";

export type AiResult<T> = { success: true; data: T } | { success: false; error: string };

const fail = (error: string): { success: false; error: string } => ({ success: false, error });

// A. Bantuan pengurus untuk aspirasi

/** Analisis (ulang) satu aspirasi — hanya pengurus. */
export async function analyzeAspiration(id: string): Promise<AiResult<TriageResult>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail(auth.error === "Forbidden" ? "Hanya pengurus yang bisa memakai fitur ini." : "Silakan login.");
  if (!isUuid(id)) return fail("ID aspirasi tidak valid.");

  const gate = await consumeAi(auth.supabase, "triage_manual");
  if (!gate.ok) return fail(gate.error);

  try {
    const data = await runTriage(auth.supabase, id);
    revalidatePath("/dashboard/aspirations");
    revalidatePath(`/dashboard/aspirations/${id}`);
    return { success: true, data };
  } catch (err) {
    return fail(aiErrorMessage(err));
  }
}

export interface SimilarAspiration {
  id: string;
  title: string;
  status: string;
  similarity: number;
}

/** Aspirasi yang mirip (tanpa AI, pg_trgm) — untuk mendeteksi duplikat. */
export async function getSimilarAspirations(id: string): Promise<AiResult<SimilarAspiration[]>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail("Hanya pengurus yang bisa memakai fitur ini.");
  if (!isUuid(id)) return fail("ID aspirasi tidak valid.");

  const { data: row } = await auth.supabase.from("aspirations").select("title, content").eq("id", id).single();
  if (!row) return fail("Aspirasi tidak ditemukan.");

  const { data, error } = await auth.supabase.rpc("similar_aspirations", {
    p_text: `${row.title} ${row.content}`,
    p_exclude: id,
    p_limit: 5,
  });
  if (error) return fail("Pencarian aspirasi mirip belum siap dipakai. Hubungi pengelola aplikasi.");

  return {
    success: true,
    data: (data ?? []).map((r: { id: string; title: string; status: string; similarity: number }) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      similarity: Math.round(r.similarity * 100) / 100,
    })),
  };
}

/** Terapkan kategori saran AI sebagai kategori aspirasi (keputusan pengurus). */
export async function applyAiCategory(id: string): Promise<AiResult<{ category: AspirationCategory }>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail("Hanya pengurus yang bisa mengubah kategori.");
  if (!isUuid(id)) return fail("ID aspirasi tidak valid.");

  const { data: row } = await auth.supabase.from("aspirations").select("ai_category").eq("id", id).single();
  if (!row?.ai_category) return fail("Belum ada saran kategori dari AI.");

  const { error } = await auth.supabase.from("aspirations").update({ category: row.ai_category }).eq("id", id);
  if (error) return fail(dbError(error.message));

  revalidatePath("/dashboard/aspirations");
  revalidatePath(`/dashboard/aspirations/${id}`);
  return { success: true, data: { category: row.ai_category as AspirationCategory } };
}

/** Draf tanggapan pengurus — SELALU diedit & dikirim manual oleh pengurus. */
export async function draftAspirationResponse(
  id: string,
  intent: "tanggapi" | "tolak" | "selesai" = "tanggapi",
): Promise<AiResult<{ text: string }>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail("Hanya pengurus yang bisa memakai fitur ini.");
  if (!isUuid(id)) return fail("ID aspirasi tidak valid.");
  if (!["tanggapi", "tolak", "selesai"].includes(intent)) return fail("Tujuan tidak valid.");

  const { data: row } = await auth.supabase
    .from("aspirations")
    .select("title, content, category, status")
    .eq("id", id)
    .single();
  if (!row) return fail("Aspirasi tidak ditemukan.");

  const gate = await consumeAi(auth.supabase, "draft_response");
  if (!gate.ok) return fail(gate.error);

  try {
    const out = await chatJson(DraftResponseSchema, {
      system: DRAFT_RESPONSE_SYSTEM,
      user: draftResponseUser({
        title: sanitizeForPrompt(row.title, 150),
        content: sanitizeForPrompt(row.content, 1600),
        category: row.category,
        status: row.status,
        intent,
      }),
      maxTokens: 450,
      temperature: 0.4,
    });
    if (!out.text) return fail("AI tidak menghasilkan draf. Coba lagi.");
    return { success: true, data: { text: out.text.slice(0, 1000) } };
  } catch (err) {
    return fail(aiErrorMessage(err));
  }
}

// B. Asisten menulis pengumuman

export interface AnnouncementDraft {
  title: string;
  content: string;
  category: string;
  priority: string;
}

export async function draftAnnouncement(notes: string): Promise<AiResult<AnnouncementDraft>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail("Hanya pengurus yang bisa memakai fitur ini.");

  const parsed = z.string().trim().min(10, "Tulis poin pengumuman minimal 10 karakter.").max(1500, "Poin maksimal 1500 karakter.").safeParse(notes);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const gate = await consumeAi(auth.supabase, "draft_announcement");
  if (!gate.ok) return fail(gate.error);

  try {
    const out = await chatJson(DraftAnnouncementSchema, {
      system: DRAFT_ANNOUNCEMENT_SYSTEM,
      // Poin ditulis pengurus untuk diumumkan ke publik; nomor kontak sengaja tidak disamarkan.
      user: draftAnnouncementUser(sanitizeForPrompt(parsed.data, 1500, { redact: false })),
      maxTokens: 900,
      temperature: 0.5,
    });
    if (!out.title || out.content.length < 10) return fail("AI tidak menghasilkan draf yang layak. Coba perjelas poinnya.");
    return { success: true, data: out };
  } catch (err) {
    return fail(aiErrorMessage(err));
  }
}

// C. Ringkasan statistik

export async function summarizeReport(days: number): Promise<AiResult<{ text: string }>> {
  const auth = await requireStaff();
  if (!auth.ok) return fail("Hanya pengurus yang bisa memakai fitur ini.");

  const safeDays = [7, 30, 90, 365].includes(days) ? days : 30;
  const summary = await getReportSummary(safeDays);
  if (!summary) return fail("Data statistik belum siap dipakai. Hubungi pengelola aplikasi.");

  const total = Object.values(summary.by_status).reduce((a, b) => a + b, 0);
  if (total === 0) return fail("Belum ada aspirasi pada periode ini untuk dirangkum.");

  const gate = await consumeAi(auth.supabase, "report");
  if (!gate.ok) return fail(gate.error);

  const compact = {
    total_aspirasi_periode: total,
    per_status: summary.by_status,
    per_kategori: summary.by_category,
    tren_bulanan: summary.trend,
    rata_rata_hari_selesai: summary.avg_resolution_days,
    paling_didukung: summary.top_supported.slice(0, 5).map((t) => ({
      judul: sanitizeForPrompt(t.title, 80),
      status: t.status,
      dukungan: t.upvotes,
    })),
    per_rt: (summary.by_rt ?? []).slice(0, 12),
  };

  try {
    const out = await chatJson(ReportSummarySchema, {
      system: REPORT_SYSTEM,
      user: reportUser(safeDays, JSON.stringify(compact)),
      maxTokens: 600,
      temperature: 0.3,
    });
    if (!out.text) return fail("AI tidak menghasilkan ringkasan. Coba lagi.");
    return { success: true, data: { text: out.text } };
  } catch (err) {
    return fail(aiErrorMessage(err));
  }
}

// E. Pemeriksaan sebelum aspirasi dikirim

type PrecheckFlagType = "kasar" | "tuduhan_individu" | "data_pribadi";

export interface PrecheckResult {
  flags: { type: PrecheckFlagType; message: string }[];
  suggestion: string;
  similar: SimilarAspiration[];
  aiChecked: boolean;
}

const FLAG_MESSAGES: Record<PrecheckFlagType, string> = {
  kasar: "Ada kata yang terkesan kasar. Bahasa yang sopan lebih mudah ditanggapi pengurus.",
  tuduhan_individu: "Hindari menuduh orang tertentu tanpa bukti. Cukup jelaskan kejadiannya.",
  data_pribadi: "Tampaknya ada data pribadi (nomor telepon, email, atau NIK). Sebaiknya dihapus.",
};

/**
 * Periksa judul & isi sebelum dikirim: data pribadi, kata kasar (aturan lokal, selalu jalan),
 * AI (opsional), dan aspirasi serupa yang sudah ada (tanpa AI). Tidak pernah memblokir
 * pengiriman — hanya memberi peringatan.
 */
export async function precheckAspiration(input: { title: string; content: string }): Promise<AiResult<PrecheckResult>> {
  const auth = await requireUser();
  if (!auth.ok) return fail("Silakan login.");

  const title = String(input?.title ?? "").slice(0, 100);
  const content = String(input?.content ?? "").slice(0, 2000);
  const text = `${title}\n${content}`;

  const flags = new Map<PrecheckFlagType, string>();
  if (detectPII(text).length) flags.set("data_pribadi", FLAG_MESSAGES.data_pribadi);
  if (hasProfanity(text)) flags.set("kasar", FLAG_MESSAGES.kasar);

  let suggestion = "";
  let aiChecked = false;
  if (content.trim().length >= 20 && isAiConfigured()) {
    const gate = await consumeAi(auth.supabase, "precheck");
    if (gate.ok) {
      try {
        const out = await chatJson(PrecheckSchema, {
          system: PRECHECK_SYSTEM,
          user: precheckUser(sanitizeForPrompt(title, 150), sanitizeForPrompt(content, 1600)),
          maxTokens: 220,
        });
        aiChecked = true;
        for (const f of out.flags) if (!flags.has(f)) flags.set(f, FLAG_MESSAGES[f]);
        suggestion = flags.size > 0 ? out.suggestion : "";
      } catch {
        // AI gagal: pemeriksaan lokal tetap berlaku
      }
    }
  }

  let similar: SimilarAspiration[] = [];
  if (content.trim().length >= 10) {
    const { data } = await auth.supabase.rpc("similar_aspirations", {
      p_text: text,
      p_exclude: null,
      p_limit: 3,
    });
    similar = (data ?? []).map((r: { id: string; title: string; status: string; similarity: number }) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      similarity: Math.round(r.similarity * 100) / 100,
    }));
  }

  return {
    success: true,
    data: {
      flags: [...flags.entries()].map(([type, message]) => ({ type, message })),
      suggestion,
      similar,
      aiChecked,
    },
  };
}

// D. Tanya asisten (warga)

interface AskSource {
  code: string;
  label: string;
  href: string;
  kind: "pengumuman" | "kegiatan";
  /** Rincian dari data asli (tanggal, jam, tempat, dst.), disusun sistem, bukan AI. */
  details: { label: string; value: string }[];
}

export interface AskResult {
  answer: string;
  sources: AskSource[];
}

export async function askAssistant(question: string): Promise<AiResult<AskResult>> {
  const auth = await requireUser();
  if (!auth.ok) return fail("Silakan login.");

  const parsed = z.string().trim().min(3, "Tulis pertanyaan minimal 3 karakter.").max(300, "Pertanyaan maksimal 300 karakter.").safeParse(question);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const gate = await consumeAi(auth.supabase, "ask");
  if (!gate.ok) return fail(gate.error);

  const { supabase, userId, role } = auth;
  const { data: me } = await supabase.from("users").select("rt_number").eq("id", userId).single();
  const myRt = normalizeRT(me?.rt_number);

  const nowIso = new Date().toISOString();
  const from = new Date(Date.now() - 7 * 86400_000).toISOString();
  const to = new Date(Date.now() + 120 * 86400_000).toISOString();

  // RLS tetap berlaku: warga hanya mendapat data yang memang boleh mereka lihat.
  const [annRes, evRes] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, content, category, created_at, expires_at, target_rt")
      .eq("is_published", true)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("events")
      .select("id, title, description, location, start_date, end_date, is_all_day, target_rt")
      .gte("start_date", from)
      .lte("start_date", to)
      .order("start_date", { ascending: true })
      .limit(60),
  ]);

  const visible = (rt?: string | null) => role !== "warga" || !rt || rt === myRt;
  const anns = (annRes.data ?? []).filter((a) => visible(a.target_rt));
  const evs = (evRes.data ?? []).filter((e) => visible(e.target_rt));

  const tokens = tokenize(parsed.data);
  const rank = <T extends { _score: number }>(items: T[], n: number) =>
    items.sort((a, b) => b._score - a._score).slice(0, n);

  const annRanked = rank(
    anns.map((a, i) => ({ a, _score: score(tokens, a.title, a.content) * 10 - i * 0.01 })),
    5,
  );
  const evRanked = rank(
    evs.map((e, i) => ({ e, _score: score(tokens, e.title, `${e.description ?? ""} ${e.location ?? ""}`) * 10 - i * 0.01 })),
    5,
  );

  const sourceMap = new Map<string, AskSource>();
  const lines: string[] = [];

  annRanked.forEach(({ a }, i) => {
    const code = `A${i + 1}`;
    sourceMap.set(code, { code, label: a.title, href: `/dashboard/announcements/${a.id}`, kind: "pengumuman", details: announcementDetails(a) });
    lines.push(
      `[${code}] PENGUMUMAN (${a.category}, terbit ${fmtDate(a.created_at, false)}${a.target_rt ? `, khusus RT ${a.target_rt}` : ""}): ${sanitizeForPrompt(a.title, 150, { redact: false })} — ${sanitizeForPrompt(a.content, 600, { redact: false })}`,
    );
  });
  evRanked.forEach(({ e }, i) => {
    const code = `K${i + 1}`;
    sourceMap.set(code, { code, label: e.title, href: `/dashboard/calendar?bulan=${wibMonth(e.start_date)}`, kind: "kegiatan", details: eventDetails(e) });
    lines.push(
      `[${code}] KEGIATAN: ${sanitizeForPrompt(e.title, 150, { redact: false })}; waktu ${fmtDate(e.start_date, !e.is_all_day)}${e.end_date ? ` s.d. ${fmtDate(e.end_date, !e.is_all_day)}` : ""}${e.location ? `; lokasi ${sanitizeForPrompt(e.location, 120, { redact: false })}` : ""}${e.target_rt ? `; khusus RT ${e.target_rt}` : ""}${e.description ? `; ${sanitizeForPrompt(e.description, 400, { redact: false })}` : ""}`,
    );
  });

  const context = lines.length ? lines.join("\n") : "(tidak ada pengumuman atau kegiatan)";

  try {
    const out = await chatJson(AskSchema, {
      system: ASK_SYSTEM,
      user: askUser({
        todayWib: fmtDate(nowIso, true),
        context,
        question: sanitizeForPrompt(parsed.data, 300),
      }),
      maxTokens: 500,
    });
    if (!out.answer) return fail("AI tidak menghasilkan jawaban. Coba lagi.");
    // Hanya sumber yang benar-benar kami berikan yang boleh ditautkan.
    const sources = [...new Set(out.sources)].map((c) => sourceMap.get(c)).filter((s): s is AskSource => !!s);
    return { success: true, data: { answer: out.answer, sources } };
  } catch (err) {
    return fail(aiErrorMessage(err));
  }
}

// Pengaturan admin

export interface AiAdminSettings {
  isAdmin: boolean;
  configured: boolean;
  enabled: boolean;
  provider: string;
  model: string;
  usageToday: number;
  globalLimit: number;
}

export async function getAiAdminSettings(): Promise<AiAdminSettings | null> {
  const auth = await requireUser();
  if (!auth.ok || auth.role !== "admin") return null;

  const cfg = getAiConfig();
  const dayStart = new Date(`${new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)}T00:00:00+07:00`).toISOString();

  const [{ data: setting }, { count }] = await Promise.all([
    auth.supabase.from("app_settings").select("value").eq("key", "ai_enabled").maybeSingle(),
    auth.supabase.from("ai_usage").select("id", { count: "exact", head: true }).gte("created_at", dayStart),
  ]);

  return {
    isAdmin: true,
    configured: isAiConfigured(),
    enabled: setting ? setting.value !== false : true,
    provider: cfg.provider,
    model: cfg.model,
    usageToday: count ?? 0,
    globalLimit: cfg.globalDailyLimit,
  };
}

export async function setAiEnabled(enabled: boolean): Promise<AiResult<{ enabled: boolean }>> {
  const auth = await requireUser();
  if (!auth.ok || auth.role !== "admin") return fail("Hanya admin yang bisa mengubah pengaturan AI.");

  const { error } = await auth.supabase
    .from("app_settings")
    .upsert({ key: "ai_enabled", value: !!enabled, updated_at: new Date().toISOString(), updated_by: auth.userId });
  if (error) return fail("Pengaturan belum tersimpan. Coba lagi.");

  revalidatePath("/dashboard", "layout");
  return { success: true, data: { enabled: !!enabled } };
}
