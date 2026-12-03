"use server";

import { createServerSupabaseClient } from "../lib/supabase/server";

export interface ReportsData {
  totalAnnouncements: number;
  totalEvents: number;
  totalAspirations: number;
  pendingAspirations: number;
  resolvedAspirations: number;
  inProgressAspirations: number;
  recentAspirations: {
    title: string;
    status: string;
    category: string;
    created_at: string;
  }[];
  resolutionRate: number;
}

export interface ReportSummary {
  days: number;
  by_category: { category: string; total: number }[];
  by_status: Record<string, number>;
  trend: { month: string; masuk: number; selesai: number }[];
  avg_resolution_days: number | null;
  top_supported: { id: string; title: string; status: string; upvotes: number }[];
  /** null bagi non-staf */
  by_rt: { rt: string; total: number; selesai: number; terbuka: number }[] | null;
}

/**
 * Ringkasan lanjutan (kategori, tren, waktu penyelesaian, dukungan terbanyak, per RT)
 * dalam satu panggilan RPC. Mengembalikan null bila migration 009 belum dijalankan.
 */
export async function getReportSummary(days = 30): Promise<ReportSummary | null> {
  const safeDays = [7, 30, 90, 365].includes(days) ? days : 30;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("report_summary", { days: safeDays });
  if (error || !data) return null;
  return data as ReportSummary;
}

export async function getReportsData(): Promise<ReportsData> {
  const supabase = await createServerSupabaseClient();

  const [
    { count: totalAnnouncements },
    { count: totalEvents },
    { count: totalAspirations },
    { count: pendingAspirations },
    { count: resolvedAspirations },
    { count: inProgressAspirations },
    { data: recentAspirations },
  ] = await Promise.all([
    supabase
      .from("announcements")
      .select("*", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("events").select("*", { count: "exact", head: true }),
    supabase.from("aspirations_public").select("*", { count: "exact", head: true }),
    supabase
      .from("aspirations_public")
      .select("*", { count: "exact", head: true })
      .eq("status", "baru"),
    supabase
      .from("aspirations_public")
      .select("*", { count: "exact", head: true })
      .eq("status", "selesai"),
    supabase
      .from("aspirations_public")
      .select("*", { count: "exact", head: true })
      .eq("status", "diproses"),
    supabase
      .from("aspirations_public")
      .select("title, status, category, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const total = totalAspirations ?? 0;
  const resolved = resolvedAspirations ?? 0;
  const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;

  return {
    totalAnnouncements: totalAnnouncements ?? 0,
    totalEvents: totalEvents ?? 0,
    totalAspirations: total,
    pendingAspirations: pendingAspirations ?? 0,
    resolvedAspirations: resolved,
    inProgressAspirations: inProgressAspirations ?? 0,
    recentAspirations: recentAspirations ?? [],
    resolutionRate,
  };
}
