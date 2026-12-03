import { formatRT } from "../../utils";

/** Rincian per RT — HANYA ditampilkan untuk pengurus (identitas RT penulis anonim tidak dibuka ke warga). */
export function RtBreakdownCard({ rows }: { rows: { rt: string; total: number; selesai: number; terbuka: number }[] }) {
  return (
    <section aria-labelledby="rt-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
        <h2 id="rt-title" className="text-[24px] text-slate-900">Aspirasi per RT</h2>
        <p className="text-[15px] text-slate-500">Hanya terlihat oleh pengurus</p>
      </div>
      {rows.length === 0 ? (
        <p className="px-6 py-10 text-center text-[16px] text-slate-500 sm:px-8">Belum ada data.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[16px]">
            <thead className="text-[14px] text-slate-500">
              <tr className="border-b border-slate-200">
                <th scope="col" className="px-4 py-3 font-normal sm:px-8">RT</th>
                <th scope="col" className="px-3 py-3 text-right font-normal">Total</th>
                <th scope="col" className="px-3 py-3 text-right font-normal">Terbuka</th>
                <th scope="col" className="px-4 py-3 text-right font-normal sm:px-8">Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.rt}>
                  <th scope="row" className="px-4 py-3 font-normal text-slate-900 sm:px-8">{r.rt === "—" ? "Tanpa RT" : formatRT(r.rt)}</th>
                  <td className="px-3 py-3 text-right font-serif text-[20px] text-slate-900">{r.total}</td>
                  <td className="px-3 py-3 text-right text-slate-700">{r.terbuka}</td>
                  <td className="px-4 py-3 text-right text-slate-700 sm:px-8">{r.selesai}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
