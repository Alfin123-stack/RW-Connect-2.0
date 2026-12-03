import { ArrowRight, Check, ThumbsUp } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal, SplitHeading } from "../ui/Reveal";
import { AppWindow, Ring } from "./AppWindow";

function Person({ name, rt, tone }: { name: string; rt: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[14px] shadow-floating">
      <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] text-white ${tone}`}>
        {name[0]}
      </span>
      <span className="text-slate-900">{name}</span>
      <span className="text-slate-400">{rt}</span>
    </span>
  );
}

function Bubble({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[20px] rounded-bl-[6px] bg-surface p-4 text-[15px] leading-snug text-slate-900 shadow-floating ${className ?? ""}`}>
      {children}
    </div>
  );
}

const SMALL = [
  {
    title: "Status yang jelas",
    body: "Setiap aspirasi punya status dari baru, diproses, sampai selesai.",
    visual: (
      <ul className="space-y-2.5 p-5 text-[13px]">
        {[
          ["Diajukan", "bg-amber-100 text-amber-800", true],
          ["Diproses", "bg-blue-100 text-blue-800", true],
          ["Selesai", "bg-emerald-100 text-emerald-800", false],
        ].map(([k, c, done]) => (
          <li key={k as string} className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
            <span className={`grid h-5 w-5 place-items-center rounded-full ${c}`}>
              {done ? <Check className="h-3 w-3" /> : <i className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <span className="text-slate-900">{k}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "Tanggapan pengurus",
    body: "Ketua RW membalas langsung di bawah aspirasi, terlihat oleh semua warga.",
    visual: (
      <div className="space-y-2.5 p-5 text-[13px]">
        <div className="rounded-xl bg-surface p-3 text-slate-700">Lampu jalan Gang Melati mati dua minggu.</div>
        <div className="ml-6 rounded-xl bg-slate-900 p-3 text-ink-fg">
          Sudah diteruskan ke petugas. Estimasi perbaikan minggu ini.
        </div>
      </div>
    ),
  },
  {
    title: "Dukungan warga",
    body: "Aspirasi yang paling banyak didukung bisa diprioritaskan pengurus.",
    visual: (
      <div className="flex items-center justify-center gap-5 p-5">
        <Ring deferred value={75} size={78} stroke={5}>
          <ThumbsUp className="h-5 w-5 text-slate-700" aria-hidden />
        </Ring>
        <div>
          <p className="text-[30px] leading-none tracking-tight text-slate-900">24</p>
          <p className="mt-1 text-[13px] text-slate-500">warga mendukung</p>
        </div>
      </div>
    ),
  },
] as const;

/** Bagian abu-abu: antarmuka aspirasi besar + pertanyaan warga yang menempel di tepinya. */
export function ParticipationSection() {
  return (
    <section
      className="relative overflow-hidden bg-slate-100 px-5 py-28 md:px-12 xl:px-20"
      aria-labelledby="aspirasi-title">
      <div className="atmosphere-lilac" aria-hidden />
      <div className="relative mx-auto max-w-stage">
        <Reveal y={14}>
          <Eyebrow>Aspirasi</Eyebrow>
        </Reveal>
        <SplitHeading
          id="aspirasi-title"
          text="Aspirasi punya status dan tanggapan"
          className="display-split text-slate-900"
        />
        <Reveal as="p" delay={250} className="mt-4 max-w-[480px] text-lead text-slate-500">
          Warga mengirim keluhan atau usulan. Pengurus mengubah statusnya dan
          menulis tanggapan yang bisa dibaca semua orang.
        </Reveal>
        <Reveal delay={380} className="mt-8">
          <ButtonLink href="/register" variant="ghost" size="md" className="arrow-nudge">
            Daftar gratis
            <ArrowRight className="h-4 w-4 opacity-60" aria-hidden />
          </ButtonLink>
        </Reveal>

        <Reveal className="mt-20" y={60} scale={0.95} threshold={0.2}>
          <div className="relative mx-auto max-w-[780px]">
            <AppWindow title="Aspirasi & laporan" action="Aspirasi baru">
              <div className="space-y-3 p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  {["Semua", "Baru", "Diproses", "Selesai"].map((c, i) => (
                    <span key={c} className={`rounded-full px-3 py-1 ${i === 0 ? "bg-slate-900 text-ink-fg" : "bg-slate-100 text-slate-600"}`}>{c}</span>
                  ))}
                  <span className="ml-auto text-slate-500">32 aspirasi</span>
                </div>
                {[
                  { t: "Lampu jalan Gang Melati mati dua minggu", c: "Infrastruktur", s: "Diproses", st: "bg-blue-50 text-blue-700", v: 24, rt: "RT 03" },
                  { t: "Selokan RT 05 tersumbat saat hujan", c: "Kebersihan", s: "Baru", st: "bg-amber-50 text-amber-700", v: 17, rt: "RT 05" },
                  { t: "Usul jadwal angkut sampah tambahan", c: "Kebersihan", s: "Selesai", st: "bg-emerald-50 text-emerald-700", v: 41, rt: "RT 02" },
                ].map((a) => (
                  <div key={a.t} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-surface p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-[13px] text-slate-700">{a.v}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] text-slate-900">{a.t}</p>
                      <p className="mt-0.5 text-[12px] text-slate-500">{a.rt} · {a.c} · warga mendukung</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${a.st}`}>{a.s}</span>
                  </div>
                ))}
                <div className="rounded-xl border border-slate-200 bg-surface p-4">
                  <p className="text-[14px] text-slate-900">Aspirasi per kategori</p>
                  <p className="text-[12px] text-slate-500">30 hari terakhir</p>
                  <div className="mt-4 space-y-2.5">
                    {[
                      ["Infrastruktur", 78, "bg-blue-400"],
                      ["Kebersihan", 52, "bg-rose-300"],
                      ["Keamanan", 34, "bg-amber-300"],
                      ["Sosial", 20, "bg-emerald-300"],
                    ].map(([k, w, c]) => (
                      <div key={k as string} className="flex items-center gap-3 text-[12px] text-slate-600">
                        <span className="w-24">{k}</span>
                        <span className="h-2 flex-1 rounded-full bg-slate-100">
                          <i
                            className={`grow-x block h-full rounded-full ${c}`}
                            style={{ width: `${w}%`, ["--rd" as string]: "700ms" } as React.CSSProperties}
                          />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </AppWindow>

            <div className="pop pointer-events-none absolute -left-[215px] top-16 z-10 hidden w-[250px] xl:block" style={{ ["--rd" as string]: "900ms" } as React.CSSProperties} aria-hidden>
              <div className="bob space-y-2">
                <Person name="Sari" rt="RT 02" tone="bg-rose-400" />
                <Bubble>Kapan jadwal kerja bakti bulan ini, dan siapa yang koordinasi?</Bubble>
              </div>
            </div>
            <div className="pop pointer-events-none absolute -right-[215px] bottom-28 z-10 hidden w-[250px] xl:block" style={{ ["--rd" as string]: "1250ms" } as React.CSSProperties} aria-hidden>
              <div className="bob space-y-2" style={{ ["--bd" as string]: "-2.5s" } as React.CSSProperties}>
                <div className="flex justify-end">
                  <Person name="Budi" rt="RT 05" tone="bg-blue-500" />
                </div>
                <Bubble>Lampu jalan Gang Melati sudah dua minggu mati. Bisa ditindaklanjuti?</Bubble>
              </div>
            </div>
          </div>
        </Reveal>

        <ul className="mt-16 grid gap-10 md:grid-cols-3">
          {SMALL.map((c, i) => (
            <Reveal as="li" key={c.title} delay={i * 140} y={40} className="group">
              <div className="overflow-hidden rounded-2xl bg-slate-200">
                <div className="zoom-in-hover">{c.visual}</div>
              </div>
              <h3 className="mt-6 text-[20px] leading-[1.35] text-slate-900">{c.title}</h3>
              <p className="mt-2 text-[18px] leading-[25px] text-slate-500">{c.body}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
