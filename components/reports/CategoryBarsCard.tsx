import { ASPIRATION_CATEGORIES } from "../../constants";

/** Aspirasi per kategori dalam periode terpilih — batang horizontal dengan angka di ujung. */
export function CategoryBarsCard({ items, days }: { items: { category: string; total: number }[]; days: number }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  const sum = items.reduce((a, b) => a + b.total, 0);
  return (
    <section aria-labelledby="kategori-title" className="rounded-2xl border border-slate-200 bg-surface p-6 sm:p-8">
      <h2 id="kategori-title" className="text-[24px] text-slate-900">Aspirasi per kategori</h2>
      <p className="text-[15px] text-slate-500">{sum} aspirasi dalam {days} hari terakhir</p>
      {items.length === 0 ? (
        <p className="mt-6 text-[16px] text-slate-500">Belum ada aspirasi pada periode ini.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {items.map((i) => {
            const label = ASPIRATION_CATEGORIES.find((c) => c.value === i.category)?.label ?? i.category;
            return (
              <li key={i.category} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-[16px] text-slate-800">{label}</span>
                <span className="h-3 flex-1 rounded-full bg-slate-100" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(i.total / max) * 100}%` }} />
                </span>
                <span className="w-8 text-right font-serif text-[22px] leading-none text-slate-900">{i.total}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
