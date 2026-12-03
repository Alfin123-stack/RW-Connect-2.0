import { Check, Pin, ThumbsUp } from "lucide-react";
import { Ring } from "./AppWindow";

/** Tampilan contoh fitur RWConnect (data contoh) untuk tab produk di landing. */

const CHIP: Record<string, string> = {
  Penting: "bg-red-50 text-red-700",
  Kegiatan: "bg-blue-50 text-blue-700",
  Kesehatan: "bg-emerald-50 text-emerald-700",
  Keamanan: "bg-amber-50 text-amber-700",
};

function Chip({ label }: { label: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] ${CHIP[label] ?? "bg-slate-100 text-slate-600"}`}>
      {label}
    </span>
  );
}

export function AnnouncementsMock() {
  const rows = [
    { t: "Jadwal kerja bakti akhir bulan", c: "Kegiatan", w: "Pak Priyatno · 2 jam lalu", pin: true, v: 128 },
    { t: "Perbaikan saluran air RT 04", c: "Penting", w: "Pak Priyatno · kemarin", v: 96 },
    { t: "Posyandu balita bulan ini", c: "Kesehatan", w: "Bu Sari · 2 hari lalu", v: 74 },
    { t: "Ronda malam: jadwal baru", c: "Keamanan", w: "Pak Dedi · 3 hari lalu", v: 61 },
  ];
  return (
    <div className="p-5 sm:p-8">
      <div className="mb-4 flex flex-wrap gap-2 text-[12px]">
        {["Semua", "Penting", "Kegiatan", "Kesehatan", "Keamanan"].map((c, i) => (
          <span
            key={c}
            className={`rounded-full px-3 py-1 ${i === 0 ? "bg-slate-900 text-ink-fg" : "bg-slate-100 text-slate-600"}`}>
            {c}
          </span>
        ))}
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {rows.map((r) => (
          <li key={r.t} className="flex items-center gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[14px] text-slate-900">
                {r.pin && <Pin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />}
                <span className="truncate">{r.t}</span>
              </p>
              <p className="mt-0.5 text-[12px] text-slate-400">{r.w}</p>
            </div>
            <Chip label={r.c} />
            <span className="hidden w-14 text-right text-[12px] text-slate-400 sm:block">{r.v} dilihat</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CalendarMock() {
  const marks: Record<number, string> = { 6: "bg-blue-400", 12: "bg-emerald-400", 15: "bg-amber-400", 21: "bg-blue-400", 28: "bg-rose-400" };
  const days = Array.from({ length: 35 }, (_, i) => i - 2);
  return (
    <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[1.4fr_1fr]">
      <div>
        <p className="mb-3 text-[14px] text-slate-900">November 2026</p>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
            <span key={d} className="py-1">{d}</span>
          ))}
          {days.map((d) => (
            <span
              key={d}
              className={`relative flex h-9 items-center justify-center rounded-lg text-[12px] ${d < 1 || d > 30 ? "text-slate-200" : d === 15 ? "bg-slate-900 text-ink-fg" : "text-slate-700"}`}>
              {d < 1 || d > 30 ? "" : d}
              {marks[d] && d !== 15 && <i className={`absolute bottom-1 h-1 w-1 rounded-full ${marks[d]}`} />}
            </span>
          ))}
        </div>
      </div>
      <ul className="space-y-3 text-[13px]">
        {[
          ["12 Nov", "Posyandu balita", "bg-emerald-400"],
          ["15 Nov", "Rapat RT 03", "bg-amber-400"],
          ["21 Nov", "Kerja bakti", "bg-blue-400"],
          ["28 Nov", "Arisan RW", "bg-rose-400"],
        ].map(([d, t, c]) => (
          <li key={t} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3">
            <i className={`h-2 w-2 rounded-full ${c}`} />
            <span className="text-slate-900">{t}</span>
            <span className="ml-auto text-slate-400">{d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AspirationsMock() {
  const rows = [
    { t: "Lampu jalan Gang Melati mati dua minggu", s: "Diproses", up: 24, r: "Sudah kami teruskan ke petugas PJU." },
    { t: "Selokan RT 05 tersumbat saat hujan", s: "Baru", up: 17, r: "" },
    { t: "Usul jadwal angkut sampah tambahan", s: "Selesai", up: 41, r: "Mulai Senin, Rabu, dan Sabtu." },
  ];
  const tone: Record<string, string> = { Baru: "bg-amber-50 text-amber-700", Diproses: "bg-blue-50 text-blue-700", Selesai: "bg-emerald-50 text-emerald-700" };
  return (
    <div className="space-y-3 p-5 sm:p-8">
      {rows.map((r) => (
        <div key={r.t} className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-start gap-3">
            <p className="flex-1 text-[14px] text-slate-900">{r.t}</p>
            <span className={`rounded-full px-2 py-0.5 text-[11px] ${tone[r.s]}`}>{r.s}</span>
          </div>
          {r.r && (
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-600">
              <span className="text-slate-900">Ketua RW:</span> {r.r}
            </p>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-400">
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden /> {r.up} warga mendukung
          </p>
        </div>
      ))}
    </div>
  );
}

export function ReportsMock() {
  const stats = [
    ["Pengumuman", "12", "bg-pandan"],
    ["Kegiatan", "9", "bg-kunyit"],
    ["Aspirasi", "32", "bg-genteng"],
    ["Belum diproses", "4", "bg-slate-100"],
  ];
  return (
    <div className="p-5 sm:p-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v, bg]) => (
          <div key={k} className={`rounded-xl p-4 ${bg}`}>
            <p className="text-[12px] text-slate-600">{k}</p>
            <p className="mt-2 text-[30px] leading-none tracking-tight text-slate-900">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.3fr]">
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-4">
          <Ring value={75} size={76} stroke={5}>
            <span className="text-[16px] text-slate-900">75%</span>
          </Ring>
          <div>
            <p className="text-[14px] text-slate-900">Tingkat penyelesaian</p>
            <p className="text-[12px] text-slate-400">24 dari 32 aspirasi</p>
          </div>
        </div>
        <ul className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-[12px] text-slate-600">
          {[
            ["Selesai", 75, "bg-emerald-400"],
            ["Diproses", 15, "bg-blue-400"],
            ["Baru", 10, "bg-amber-400"],
          ].map(([k, v, c]) => (
            <li key={k as string} className="flex items-center gap-3">
              <span className="w-16">{k}</span>
              <span className="h-1.5 flex-1 rounded-full bg-slate-100">
                <i className={`block h-full rounded-full ${c}`} style={{ width: `${v}%` }} />
              </span>
              <span className="w-8 text-right text-slate-900">{v}%</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[12px] text-slate-400">
        <Check className="h-3.5 w-3.5" aria-hidden /> Data contoh
      </p>
    </div>
  );
}
