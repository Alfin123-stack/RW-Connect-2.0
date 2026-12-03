import type { Metadata } from "next";

import { PageHeader } from "../../../components/ui/PageHeader";
import Link from "next/link";
import { getReportsData, getReportSummary } from "../../../actions/reports";

import { ReportsStats } from "../../../components/reports/ReportsStats";

import { AspirationStatusCard } from "../../../components/reports/AspirationStatusCard";

import { RecentAspirationsCard } from "../../../components/reports/RecentAspirationsCard";
import { CategoryBarsCard } from "../../../components/reports/CategoryBarsCard";
import { TrendCard } from "../../../components/reports/TrendCard";
import { TopSupportedCard } from "../../../components/reports/TopSupportedCard";
import { RtBreakdownCard } from "../../../components/reports/RtBreakdownCard";
import { AiSummaryCard } from "../../../components/reports/AiSummaryCard";
import { getCurrentUserRole } from "../../../lib/auth";
import { getAiAvailability } from "../../../lib/ai/status";
import { createServerSupabaseClient } from "../../../lib/supabase/server";
import { cn } from "../../../utils";

const PERIODS = [
  { days: 7, label: "7 hari" },
  { days: 30, label: "30 hari" },
  { days: 90, label: "90 hari" },
  { days: 365, label: "1 tahun" },
] as const;

export const metadata: Metadata = {
  title: "Laporan & Statistik",
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ hari?: string }>;
}) {
  const { hari } = await searchParams;
  const days = PERIODS.find((p) => String(p.days) === hari)?.days ?? 30;
  const summary = await getReportSummary(days);
  const { isAdmin } = await getCurrentUserRole();
  const showAi = isAdmin && !!summary && (await getAiAvailability(await createServerSupabaseClient()));

  const {
    totalAnnouncements,
    totalEvents,
    totalAspirations,
    pendingAspirations,
    resolvedAspirations,
    inProgressAspirations,
    recentAspirations,
    resolutionRate,
  } = await getReportsData();

  const stats = [
    {
      label: "Total Pengumuman",
      value: totalAnnouncements,
      type: "announcements",
    },

    {
      label: "Total Kegiatan",
      value: totalEvents,
      type: "events",
    },

    {
      label: "Total Aspirasi",
      value: totalAspirations,
      type: "aspirations",
    },

    {
      label: "Aspirasi Selesai",
      value: resolvedAspirations,
      type: "resolved",
    },

    {
      label: "Menunggu Tindak",
      value: pendingAspirations,
      type: "pending",
    },

    {
      label: "Tingkat penyelesaian",
      value: `${resolutionRate}%`,
      type: "rate",
    },
  ];

  const aspirationStatusItems = [
    {
      label: "Baru",

      count: pendingAspirations,

      color: "bg-amber-500",

      pct: totalAspirations ? (pendingAspirations / totalAspirations) * 100 : 0,
    },

    {
      label: "Diproses",

      count: inProgressAspirations,

      color: "bg-blue-500",

      pct: totalAspirations
        ? (inProgressAspirations / totalAspirations) * 100
        : 0,
    },

    {
      label: "Selesai",

      count: resolvedAspirations,

      color: "bg-emerald-600",

      pct: totalAspirations
        ? (resolvedAspirations / totalAspirations) * 100
        : 0,
    },
  ];

  return (
    <div
      className="
        space-y-5 sm:space-y-6
        animate-fade-in
        w-full
      ">
      {/* Header */}
      <PageHeader title="Laporan & Statistik" description="Ringkasan aktivitas warga dan pengurus RW" />

      {/* Periode */}
      <nav aria-label="Periode laporan" className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p.days}
            href={p.days === 30 ? "/dashboard/reports" : `/dashboard/reports?hari=${p.days}`}
            aria-current={p.days === days ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-full border px-4 text-[15px] transition-colors",
              p.days === days ? "border-slate-900 bg-slate-900 text-ink-fg" : "border-slate-300 text-slate-700 hover:border-slate-900",
            )}>
            {p.label}
          </Link>
        ))}
      </nav>

      {/* Stats */}
      <div className="w-full">
        <ReportsStats stats={stats} />
      </div>

      {/* Bottom section */}
      <div
        className="
          grid
          grid-cols-1
          lg:grid-cols-2
          gap-4 sm:gap-6
          w-full
        ">
        <div className="min-w-0">
          <AspirationStatusCard items={aspirationStatusItems} />
        </div>

        <div className="min-w-0">
          <RecentAspirationsCard aspirations={recentAspirations} />
        </div>
      </div>

      {showAi && <AiSummaryCard days={days} />}

      {summary && (
        <>
          <div className="grid w-full grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
            <div className="min-w-0">
              <CategoryBarsCard items={summary.by_category} days={summary.days} />
            </div>
            <div className="min-w-0">
              <TrendCard trend={summary.trend} avgDays={summary.avg_resolution_days} />
            </div>
          </div>
          <div className="grid w-full grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
            <div className="min-w-0">
              <TopSupportedCard items={summary.top_supported} />
            </div>
            {summary.by_rt && (
              <div className="min-w-0">
                <RtBreakdownCard rows={summary.by_rt} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
