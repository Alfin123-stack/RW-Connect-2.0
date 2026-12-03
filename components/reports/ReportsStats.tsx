import { Ring } from "../landing/AppWindow";

interface Stat {
  label: string;
  value: number | string;
  type: string;
}

/**
 * Rapor lingkungan: satu cincin besar untuk tingkat penyelesaian + deretan angka serif
 * dengan garis rambut.
 */
export function ReportsStats({ stats }: { stats: Stat[] }) {
  const rate = stats.find((s) => s.type === "rate");
  const rest = stats.filter((s) => s.type !== "rate");
  const pct = rate ? Math.max(0, Math.min(100, parseInt(String(rate.value), 10) || 0)) : 0;

  return (
    <section aria-label="Ringkasan statistik" className="grid items-center gap-8 rounded-2xl border border-slate-200 bg-surface p-6 sm:p-8 lg:grid-cols-[auto_1fr] lg:gap-12">
      {rate && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Ring value={pct} size={150} stroke={10}>
            <span className="font-serif text-[40px] leading-none text-slate-900">{pct}%</span>
          </Ring>
          <div className="min-w-[10rem] flex-1 break-words">
            <p className="text-[20px] text-slate-900">{rate.label}</p>
            <p className="mt-1 max-w-[22ch] text-[15px] leading-snug text-slate-500">Aspirasi yang sudah selesai ditangani pengurus.</p>
          </div>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:border-l lg:border-slate-200 lg:pl-12">
        {rest.map((s) => (
          <div key={s.label}>
            <dd className="font-serif text-[40px] leading-none text-slate-900 sm:text-[48px]">{s.value}</dd>
            <dt className="mt-2 text-[15px] text-slate-600">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
