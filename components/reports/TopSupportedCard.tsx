import Link from "next/link";
import { ThumbsUp } from "lucide-react";
import { CapStatus, type CapTone } from "../ui/CapStatus";

/** Aspirasi yang masih terbuka dengan dukungan warga terbanyak — bahan prioritas pengurus. */
export function TopSupportedCard({ items }: { items: { id: string; title: string; status: string; upvotes: number }[] }) {
  return (
    <section aria-labelledby="prioritas-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
        <h2 id="prioritas-title" className="text-[24px] text-slate-900">Paling didukung warga</h2>
        <p className="text-[15px] text-slate-500">Aspirasi yang masih terbuka, urut dukungan terbanyak</p>
      </div>
      {items.length === 0 ? (
        <p className="px-6 py-10 text-center text-[16px] text-slate-500 sm:px-8">Tidak ada aspirasi terbuka.</p>
      ) : (
        <ol className="divide-y divide-slate-200">
          {items.map((a, i) => (
            <li key={a.id} className="flex items-center gap-4 px-6 py-4 sm:px-8">
              <span className="w-6 font-serif text-[24px] text-slate-400" aria-hidden>{i + 1}</span>
              <Link href={`/dashboard/aspirations/${a.id}`} className="min-w-0 flex-1 truncate text-[17px] text-slate-900 underline-offset-4 hover:underline">
                {a.title}
              </Link>
              <CapStatus tone={a.status as CapTone}>{a.status === "baru" ? "Baru" : "Diproses"}</CapStatus>
              <span className="flex w-14 items-center justify-end gap-1.5 text-[15px] text-slate-700">
                <ThumbsUp className="h-4 w-4" aria-hidden />
                {a.upvotes}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
