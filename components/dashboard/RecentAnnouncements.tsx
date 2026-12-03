import Link from "next/link";
import { Pin } from "lucide-react";
import { Announcement } from "../../types";
import { formatMonthShort, formatRelativeTime, truncate, wibParts } from "../../utils";
import { ROUTES } from "../../constants";
import { CapStatus } from "../ui/CapStatus";
import { KawungBand } from "../ui/KawungBand";

const MONTH = formatMonthShort;
const strip = (s: string) => truncate(s.replace(/<[^>]*>/g, ""), 220);

/** "Papan pengumuman": yang pertama dipaku besar di atas kertas, sisanya baris bertanggal. */
export function RecentAnnouncements({ announcements }: { announcements: Announcement[] }) {
  const [first, ...rest] = announcements;
  return (
    <section aria-labelledby="papan-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="papan-title" className="text-[26px] text-slate-900">Papan pengumuman</h2>
        <Link href={ROUTES.ANNOUNCEMENTS} className="inline-flex min-h-10 shrink-0 items-center text-[15px] text-slate-600 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">
          Semua pengumuman
        </Link>
      </div>

      {!first ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center text-[17px] text-slate-500">
          Papan masih kosong. Pengumuman dari pengurus akan dipaku di sini.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-paper">
          <KawungBand height={10} />
          <Link href={ROUTES.ANNOUNCEMENTS} className="group relative block px-6 pb-6 pt-5 sm:px-8">
            {first.is_pinned && <Pin className="absolute right-6 top-5 h-5 w-5 -rotate-12 text-accent" aria-label="Disematkan" />}
            <p className="flex items-center gap-3 text-[14px] text-slate-500">
              {(first.priority === "tinggi" || first.category === "penting") && <CapStatus tone="penting">Penting</CapStatus>}
              <span>{formatRelativeTime(first.created_at)}</span>
            </p>
            <h3 className="mt-3 font-serif text-[28px] font-normal leading-[1.2] text-slate-900 group-hover:underline decoration-accent decoration-2 underline-offset-4 sm:text-[32px]">
              {first.title}
            </h3>
            <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.6] text-slate-600">{strip(first.content)}</p>
          </Link>
          {rest.length > 0 && (
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {rest.map((a) => {
                const d = new Date(a.created_at);
                return (
                  <li key={a.id}>
                    <Link href={ROUTES.ANNOUNCEMENTS} className="group flex items-center gap-5 px-6 py-4 transition-colors hover:bg-slate-100/70 sm:px-8">
                      <span className="w-11 shrink-0 text-center leading-none" aria-hidden>
                        <span className="block font-serif text-[26px] text-slate-900">{wibParts(d).day}</span>
                        <span className="mt-1 block text-[12px] uppercase tracking-[0.1em] text-slate-500">{MONTH(d)}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] text-slate-900 group-hover:underline underline-offset-4">{a.title}</span>
                        <span className="block truncate text-[14px] text-slate-500">
                          {a.category} · {formatRelativeTime(a.created_at)}
                        </span>
                      </span>
                      {a.priority === "tinggi" && <CapStatus tone="penting">Penting</CapStatus>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
