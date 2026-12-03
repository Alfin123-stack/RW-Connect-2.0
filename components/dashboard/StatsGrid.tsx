interface StatsGridProps {
  stats: {
    announcements: number;
    events: number;
    aspirations: number;
    pendingAspirations: number;
  };
}

/** Angka ringkas ala buku besar: serif besar, garis rambut sebagai pemisah — bukan tile berwarna. */
export function StatsGrid({ stats }: StatsGridProps) {
  const items = [
    { v: stats.announcements, l: "pengumuman aktif" },
    { v: stats.events, l: "kegiatan mendatang" },
    { v: stats.aspirations, l: "aspirasi masuk" },
    { v: stats.pendingAspirations, l: "perlu ditindak", hot: stats.pendingAspirations > 0 },
  ];
  return (
    <dl className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 lg:grid-cols-4">
      {items.map((it, i) => (
        <div key={it.l} className={`px-4 py-5 sm:px-6 ${i >= 2 ? "border-t border-slate-200 lg:border-t-0" : ""} ${i % 2 === 0 ? "pl-0 sm:pl-0 lg:pl-6" : ""} ${i === 0 ? "lg:pl-0" : ""}`}>
          <dd className={`font-serif text-[40px] leading-none sm:text-[48px] ${it.hot ? "text-accent" : "text-slate-900"}`}>{it.v}</dd>
          <dt className="mt-2 text-[15px] text-slate-600">{it.l}</dt>
        </div>
      ))}
    </dl>
  );
}
