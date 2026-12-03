import Link from "next/link";
import { ArrowUp, PenLine } from "lucide-react";
import { ROUTES } from "../../constants";

/** Kotak "Tulis" (seperti di hero landing): satu pintu masuk, bukan empat tile aksi. */
export function QuickActions({ isStaff = false }: { isStaff?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
      <Link
        href={ROUTES.ASPIRATIONS}
        className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-[17px] text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-700">
        <PenLine className="h-5 w-5 shrink-0" aria-hidden />
        <span className="flex-1">Ada yang mengganjal di lingkungan? Tulis aspirasimu…</span>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-ink-fg transition-transform group-hover:-translate-y-0.5" aria-hidden>
          <ArrowUp className="h-4 w-4" />
        </span>
      </Link>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 px-1 text-[15px] text-slate-600">
        <Link href={ROUTES.CALENDAR} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Lihat kalender</Link>
        <Link href={ROUTES.REPORTS} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Buat laporan</Link>
        <Link href={ROUTES.POLLS} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Ikut polling</Link>
        <Link href={ROUTES.CASH} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Lihat kas</Link>
        <Link href={ROUTES.INCIDENTS} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Lapor kejadian</Link>
        {isStaff && (
          <Link href={ROUTES.ANNOUNCEMENTS} className="inline-flex min-h-10 items-center underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Tulis pengumuman</Link>
        )}
      </div>
    </div>
  );
}
