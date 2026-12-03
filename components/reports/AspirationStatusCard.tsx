interface StatusItem {
  label: string;
  count: number;
  color: string;
  pct: number;
}

/** Status aspirasi sebagai satu batang bertumpuk + legenda — lebih terbaca daripada tiga batang terpisah. */
export function AspirationStatusCard({ items }: { items: StatusItem[] }) {
  const total = items.reduce((a, b) => a + b.count, 0);
  return (
    <section aria-labelledby="status-title" className="rounded-2xl border border-slate-200 bg-surface p-6 sm:p-8">
      <h2 id="status-title" className="text-[24px] text-slate-900">Status aspirasi</h2>
      <p className="text-[15px] text-slate-500">{total} aspirasi secara keseluruhan</p>

      <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={items.map((i) => `${i.label} ${i.count}`).join(", ")}>
        {items.map((i) => (i.count > 0 ? <span key={i.label} className={`${i.color} h-full`} style={{ width: `${i.pct}%` }} /> : null))}
      </div>

      <ul className="mt-6 divide-y divide-slate-200">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-3 py-3.5">
            <span className={`h-3 w-3 rounded-full ${i.color}`} aria-hidden />
            <span className="flex-1 text-[17px] text-slate-800">{i.label}</span>
            <span className="text-[14px] text-slate-500">{Math.round(i.pct)}%</span>
            <span className="w-10 text-right font-serif text-[26px] leading-none text-slate-900">{i.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
