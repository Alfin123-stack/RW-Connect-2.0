import Link from "next/link";
import { ROUTES } from "../../constants";
import { CapStatus, type CapTone } from "../ui/CapStatus";
import { formatRelativeTime } from "../../utils";

interface RecentAspiration {
  id?: string;
  title: string;
  status: string;
  category?: string;
  created_at?: string;
}

/** Aspirasi terbaru sebagai daftar buku besar: judul, kategori & waktu, cap status di kanan. */
export function RecentAspirationsCard({ aspirations }: { aspirations: RecentAspiration[] }) {
  return (
    <section aria-labelledby="terbaru-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <div className="flex items-baseline justify-between border-b border-slate-200 px-6 py-5 sm:px-8">
        <h2 id="terbaru-title" className="text-[24px] text-slate-900">Aspirasi terbaru</h2>
        <Link href={ROUTES.ASPIRATIONS} className="inline-flex min-h-10 items-center text-[15px] text-slate-600 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Semua</Link>
      </div>
      {aspirations.length === 0 ? (
        <p className="px-6 py-12 text-center text-[16px] text-slate-500">Belum ada aspirasi masuk.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {aspirations.map((a) => (
            <li key={a.id ?? a.title}>
              <Link href={a.id ? `${ROUTES.ASPIRATIONS}/${a.id}` : ROUTES.ASPIRATIONS} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-slate-100/70 sm:px-8">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] text-slate-900">{a.title}</span>
                  <span className="block truncate text-[14px] text-slate-500">
                    {a.category}{a.created_at ? ` · ${formatRelativeTime(a.created_at)}` : ""}
                  </span>
                </span>
                <CapStatus tone={a.status as CapTone}>{a.status}</CapStatus>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
