import { format } from "date-fns";
import { id } from "date-fns/locale";

/** Aspirasi masuk vs selesai per bulan (6 bulan terakhir) — batang berpasangan. */
export function TrendCard({ trend, avgDays }: { trend: { month: string; masuk: number; selesai: number }[]; avgDays: number | null }) {
  const max = Math.max(1, ...trend.flatMap((t) => [t.masuk, t.selesai]));
  const label = (m: string) => format(new Date(`${m}-01T00:00:00`), "MMM", { locale: id });
  return (
    <section aria-labelledby="tren-title" className="rounded-2xl border border-slate-200 bg-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="tren-title" className="text-[24px] text-slate-900">Tren 6 bulan</h2>
        <p className="text-[15px] text-slate-500">
          Rata-rata penyelesaian:{" "}
          <b className="font-medium text-slate-900">{avgDays === null ? "belum ada data" : `${avgDays} hari`}</b>
        </p>
      </div>

      <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5" role="img" aria-label={trend.map((t) => `${label(t.month)}: ${t.masuk} masuk, ${t.selesai} selesai`).join("; ")}>
        {trend.map((t) => (
          <div key={t.month} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="flex flex-1 items-end justify-center gap-1">
              <span className="relative flex h-full w-1/2 max-w-[22px] items-end">
                <span className="block w-full rounded-t bg-accent" style={{ height: `${(t.masuk / max) * 100}%`, minHeight: t.masuk ? 3 : 0 }} />
              </span>
              <span className="relative flex h-full w-1/2 max-w-[22px] items-end">
                <span className="block w-full rounded-t bg-pandan-ink/70" style={{ height: `${(t.selesai / max) * 100}%`, minHeight: t.selesai ? 3 : 0 }} />
              </span>
            </div>
            <p className="mt-2 text-center text-[13px] capitalize text-slate-500">{label(t.month)}</p>
          </div>
        ))}
      </div>

      <ul className="mt-4 flex gap-5 text-[14px] text-slate-600">
        <li className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-accent" aria-hidden />Masuk</li>
        <li className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-pandan-ink/70" aria-hidden />Selesai</li>
      </ul>
    </section>
  );
}
