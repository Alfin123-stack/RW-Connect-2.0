"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, AtSign, Bell, Check, Clock, ThumbsUp } from "lucide-react";
import { HeroCTA } from "./HeroCTA";
import { SplitHeading } from "../ui/Reveal";
import { easeInOut, easeOut, seg, useScrollLinked } from "../../hooks/useScrollLinked";

const PROMPT = "Lampu jalan Gang Melati mati dua minggu.";
const PINNED_QUERY = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
const NAV = ["Beranda", "Pengumuman", "Kalender", "Aspirasi", "Laporan"] as const;
const DAYS = ["S", "S", "R", "K", "J", "S", "M"] as const;
// denah keaktifan warga per RT (8 RT × 6 blok); nilai = intensitas
const HEAT = [
  0.2, 0.55, 0.85, 0.35, 0.95, 0.6, 0.25, 0.7, 0.9, 0.45, 0.6, 0.85, 0.3, 0.65, 0.4, 0.9,
  0.5, 0.25, 0.75, 0.5, 0.6, 0.35, 0.85, 0.55, 0.15, 0.5, 0.8, 0.3, 0.9, 0.6, 0.2, 0.7,
  0.95, 0.4, 0.55, 0.85, 0.25, 0.65, 0.35, 0.9, 0.5, 0.2, 0.75, 0.45, 0.6, 0.3, 0.85, 0.55,
];

const v = (o: Record<string, string>) => o as unknown as React.CSSProperties;

/**
 * Hero dua mode:
 *  • lg+ tanpa reduced-motion → "pinned": judul memudar, kartu terbang lalu menyatu menjadi
 *    dashboard, aspirasi diketik & dikirim, lalu tampil perjalanan statusnya sampai selesai —
 *    digerakkan scroll lewat CSS variable (--p dan turunannya).
 *  • selain itu → alur biasa dengan dashboard statis.
 */
export function HeroSection() {
  const [typed, setTyped] = useState(0);

  const onFrame = useCallback((el: HTMLElement, p: number) => {
    const set = (k: string, n: number) => el.style.setProperty(k, n.toFixed(4));
    set("--p", p);
    set("--tx", easeOut(seg(p, 0, 0.16)));
    set("--w", easeInOut(seg(p, 0.03, 0.3)));
    set("--e", easeOut(seg(p, 0.02, 0.3)));
    set("--ui", seg(p, 0.2, 0.32));
    set("--cur", seg(p, 0.34, 0.5));
    set("--home", 1 - seg(p, 0.5, 0.58));
    set("--chat", seg(p, 0.53, 0.61));
    set("--draw", easeOut(seg(p, 0.6, 0.74)));
    set("--t1", easeOut(seg(p, 0.72, 0.78)));
    set("--t2", easeOut(seg(p, 0.77, 0.83)));
    set("--t3", easeOut(seg(p, 0.82, 0.88)));
    set("--scroll", easeInOut(seg(p, 0.76, 0.97)));
    const n = Math.round(seg(p, 0.28, 0.46) * PROMPT.length);
    setTyped((prev) => (prev === n ? prev : n));
  }, []);

  const ref = useScrollLinked<HTMLElement>(onFrame, { query: PINNED_QUERY, mode: "pin" });

  return (
    <section ref={ref} className="hero relative isolate bg-bg" aria-labelledby="hero-title">
      <div className="hero-sticky relative overflow-hidden pb-20 pt-[128px] sm:pt-[144px] lg:pb-0 lg:pt-0">
        {/* Atmosfer fajar: terakota · kunyit · pandan, bergerak pelan + paralaks */}
        <div className="sky" aria-hidden>
          <div className="sky-par">
            <i className="blob b1" />
            <i className="blob b2" />
            <i className="blob b3" />
            <i className="blob b4" />
            <i className="blob b5" />
          </div>
        </div>
        <div
          className="hero-hide-pinned pointer-events-none absolute inset-x-0 bottom-0 z-0 h-48 bg-linear-to-b from-transparent to-bg"
          aria-hidden
        />

        {/* Judul */}
        <div className="hero-copy relative z-10 mx-auto max-w-container px-5 md:px-12 xl:px-20">
          <div className="mx-auto flex max-w-[920px] flex-col items-center text-center">
            <Link
              href="#fitur"
              style={v({ "--d": "0.05s" })}
              className="rise arrow-nudge mb-8 inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-bg/60 px-4 py-2 text-[14px] text-slate-700 backdrop-blur transition-colors duration-200 hover:bg-bg/90">
              <Bell className="h-3.5 w-3.5 text-slate-500" aria-hidden />
              Baru: notifikasi otomatis ke semua warga
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />
            </Link>

            <SplitHeading
              as="h1"
              id="hero-title"
              text={"Satu tempat\nuntuk seluruh warga"}
              delay={120}
              className="display-hero text-slate-900"
            />

            <p
              style={v({ "--d": "0.55s" })}
              className="rise mt-6 max-w-[520px] text-[18px] leading-[1.55] text-slate-600 sm:text-[20px] sm:leading-[1.5]">
              RWConnect menyatukan pengumuman, kegiatan, dan aspirasi lingkungan,
              supaya semua warga tahu yang terjadi dan bisa ikut bergerak.
            </p>

            <div style={v({ "--d": "0.7s" })} className="rise mt-8">
              <HeroCTA />
            </div>
          </div>
        </div>

        {/* Objek kerja: dashboard RWConnect */}
        <div className="hero-stage relative z-10 mx-auto mt-14 max-w-[1000px] px-5 sm:mt-16 lg:max-w-none lg:px-0">
          <div className="hero-window text-left">
            <div className="hero-chrome flex items-center gap-3 border-b border-slate-200 px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden>
                <i className="block h-2.5 w-2.5 rounded-full bg-slate-300" />
                <i className="block h-2.5 w-2.5 rounded-full bg-slate-300" />
                <i className="block h-2.5 w-2.5 rounded-full bg-slate-300" />
              </span>
              <span className="text-[12px] text-slate-700">Beranda</span>
              <span className="ml-auto text-[11px] text-slate-500">Data contoh</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[170px_1fr]">
              <nav aria-hidden className="hero-sidebar hidden border-r border-slate-200 bg-slate-50/80 p-3 md:block">
                <p className="mb-3 flex items-center gap-2 text-[12px] text-slate-900">
                  <span className="grid h-5 w-5 place-items-center rounded-md bg-slate-900 text-[9px] font-medium text-ink-fg">07</span>
                  RW 07
                </p>
                <ul className="space-y-0.5 text-[12px] text-slate-600">
                  {NAV.map((n, i) => (
                    <li key={n} className={i === 0 ? "rounded-md bg-slate-900/5 px-2 py-1.5 text-slate-900" : "px-2 py-1.5"}>
                      {n}
                    </li>
                  ))}
                </ul>
                <p className="mb-1.5 mt-5 px-2 text-[10px] text-slate-500">RT</p>
                <ul className="space-y-0.5 text-[12px] text-slate-600">
                  {["RT 01", "RT 02", "RT 03", "RT 04"].map((n) => (
                    <li key={n} className="px-2 py-1">{n}</li>
                  ))}
                </ul>
              </nav>

              <div className="hero-main relative p-5 md:p-6">
                {/* Beranda */}
                <div className="hero-home">
                  <h3 className="fade-ui font-serif text-[26px] font-normal leading-tight text-slate-900">
                    Selamat pagi, Bu Rina
                  </h3>

                  <div className="fade-ui mt-4 grid gap-4 md:grid-cols-[1fr_190px]">
                    <div className="rounded-xl border border-slate-200 bg-surface p-3">
                      <p className={`min-h-[18px] text-[12px] ${typed > 0 ? "text-slate-900" : "text-slate-500"}`}>
                        {typed > 0 ? PROMPT.slice(0, typed) : "Tulis pengumuman atau aspirasi"}
                        {typed > 0 && <span className="ml-px inline-block h-3 w-px translate-y-0.5 animate-pulse bg-slate-900" />}
                      </p>
                      <div className="mt-6 flex items-center gap-2 text-slate-500">
                        <AtSign className="h-3.5 w-3.5" aria-hidden />
                        <Clock className="h-3.5 w-3.5" aria-hidden />
                        <span className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-ink-fg">
                          <ArrowUp className="h-3 w-3" aria-hidden />
                        </span>
                      </div>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-[11px] text-slate-500">Terakhir dibuka</p>
                      <ul className="mt-2 space-y-1.5 text-[12px] text-slate-600">
                        {["Jadwal ronda bulan ini", "Lampu jalan Gang Melati", "Iuran kebersihan"].map((t) => (
                          <li key={t} className="flex items-center gap-2">
                            <Bell className="h-3 w-3 text-slate-400" aria-hidden />
                            <span className="truncate">{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                    {/* Denah keaktifan per RT */}
                    <div
                      className="tile col-span-2 row-span-2 rounded-xl bg-pandan p-4 text-pandan-ink"
                      style={v({ "--dx": "-367px", "--dy": "-640px", "--rot": "-3deg", "--s0": "0.5" })}>
                      <p className="text-[12px]">Keaktifan warga per RT</p>
                      <p className="mt-1 text-[34px] leading-none">3.503</p>
                      <p className="mt-1 text-[11px] opacity-80">warga aktif minggu ini</p>
                      <div className="mt-4 grid grid-cols-8 gap-1" aria-hidden>
                        {HEAT.map((a, i) => (
                          <i
                            key={i}
                            className="grow-y block aspect-square rounded-[3px] bg-[var(--hs)]"
                            style={v({ opacity: String(a), "--i": String(i % 14) })}
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex justify-between text-[10px] opacity-70" aria-hidden>
                        <span>RT 01</span>
                        <span>RT 08</span>
                      </div>
                    </div>

                    {/* Kegiatan minggu ini */}
                    <div
                      className="tile col-span-2 rounded-xl border border-slate-200 bg-surface p-4"
                      style={v({ "--dx": "-945px", "--dy": "-960px", "--rot": "-2deg", "--s0": "0.45" })}>
                      <p className="text-[12px] text-slate-600">Kegiatan minggu ini</p>
                      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px]">
                        {DAYS.map((d, i) => (
                          <span
                            key={i}
                            className={`rounded-md py-1.5 ${i === 3 ? "bg-accent text-ink-fg" : "bg-slate-100 text-slate-700"}`}>
                            {d}
                          </span>
                        ))}
                      </div>
                      <ul className="mt-2 text-[12px]">
                        {[["Rapat RT 03", "Kam 19.00"], ["Kerja bakti", "Min 07.00"]].map(([k, t]) => (
                          <li key={k} className="flex justify-between border-b border-slate-200 py-1.5 text-slate-600 last:border-0">
                            <span>{k}</span>
                            <span className="text-slate-900">{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Aspirasi ditangani */}
                    <div
                      className="tile rounded-xl bg-genteng p-4 text-genteng-ink"
                      style={v({ "--dx": "450px", "--dy": "-1040px", "--rot": "3deg", "--s0": "0.2" })}>
                      <p className="text-[12px]">Aspirasi ditangani</p>
                      <p className="mt-1 text-[30px] leading-none">75%</p>
                      <div className="mt-2 flex gap-1" aria-hidden>
                        {[0, 1, 2, 3].map((i) => (
                          <i key={i} className={`h-1.5 flex-1 rounded-full ${i < 3 ? "bg-genteng-ink" : "bg-genteng-ink/25"}`} />
                        ))}
                      </div>
                      <p className="mt-1.5 text-[11px] opacity-80">24 dari 32 selesai</p>
                    </div>

                    {/* Perlu ditindak */}
                    <div className="fade-ui rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-[12px] text-slate-600">Perlu ditindak</p>
                      <p className="mt-2 text-[30px] leading-none text-slate-900">4</p>
                      <p className="mt-1 text-[11px] text-slate-500">aspirasi baru</p>
                    </div>
                  </div>
                </div>

                {/* Perjalanan aspirasi (hanya mode pinned) */}
                <div className="hero-chat p-6 md:p-8" aria-hidden>
                  <div className="hero-chat-inner mx-auto max-w-[680px] space-y-5">
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-pandan text-[10px] text-pandan-ink">BR</span>
                        <p className="text-[13px] text-slate-900">Bu Rina <span className="text-slate-500">· RT 03</span></p>
                        <span className="ml-auto rounded-full bg-kunyit px-2 py-0.5 text-[11px] text-kunyit-ink">Infrastruktur</span>
                      </div>
                      <p className="mt-3 text-[14px] leading-[1.55] text-slate-900">{PROMPT}</p>
                      <p className="mt-1 text-[13px] leading-[1.55] text-slate-600">
                        Sudah gelap dan rawan, terutama untuk anak-anak yang pulang sekolah sore hari. Mohon ditindaklanjuti.
                      </p>
                      <div className="mt-3 flex items-center gap-4 text-[12px] text-slate-500" style={v({ opacity: "var(--draw)" })}>
                        <span className="flex items-center gap-1.5"><ThumbsUp className="h-3.5 w-3.5" /> 24 warga mendukung</span>
                        <span>Anonim: tidak</span>
                      </div>
                    </div>

                    {/* Perjalanan status */}
                    <div className="rounded-xl border border-slate-200 bg-surface p-4">
                      <p className="text-[12px] text-slate-500">Perjalanan status</p>
                      <div className="relative mt-4 flex justify-between px-2 text-[12px]">
                        <span className="absolute left-5 right-5 top-[11px] h-px bg-slate-200" />
                        <span className="absolute left-5 right-5 top-[11px] h-px origin-left bg-accent" style={v({ transform: "scaleX(var(--draw))" })} />
                        {[
                          { l: "Baru", s: "1" },
                          { l: "Diproses", s: "var(--t1)" },
                          { l: "Selesai", s: "var(--t2)" },
                        ].map((st, i) => (
                          <span key={st.l} className="relative z-10 flex flex-col items-center gap-1.5">
                            <span className="grid h-[22px] w-[22px] place-items-center rounded-full border border-slate-300 bg-surface">
                              <span className="grid h-full w-full place-items-center rounded-full bg-accent text-ink-fg" style={v({ opacity: st.s })}>
                                {i === 2 ? <Check className="h-3 w-3" /> : <i className="h-1.5 w-1.5 rounded-full bg-ink-fg" />}
                              </span>
                            </span>
                            <span className="text-slate-700">{st.l}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Tanggapan Ketua RW */}
                    <div className="rounded-xl bg-slate-100 p-4" style={v({ opacity: "var(--t1)", transform: "translateY(calc((1 - var(--t1)) * 14px))" })}>
                      <p className="text-[12px] text-slate-900">Pak Priyatno <span className="text-slate-500">· Ketua RW</span></p>
                      <p className="mt-1 text-[13px] leading-[1.55] text-slate-700">Sudah kami teruskan ke petugas PJU. Estimasi perbaikan minggu ini.</p>
                    </div>
                  </div>

                  {/* Notifikasi */}
                  <div
                    className="absolute bottom-6 right-8 flex max-w-[260px] items-start gap-2.5 rounded-xl border border-slate-200 bg-surface p-3 shadow-floating"
                    style={v({ opacity: "var(--t3)", transform: "translateY(calc((1 - var(--t3)) * 16px))" })}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pandan text-pandan-ink"><Bell className="h-3.5 w-3.5" /></span>
                    <p className="text-[12px] leading-[1.45] text-slate-700">
                      <span className="text-slate-900">Aspirasi kamu selesai ditangani.</span> Terima kasih sudah bersuara.
                    </p>
                  </div>
                </div>

                {/* Kursor pengguna */}
                <div className="hero-cursor items-start gap-1" aria-hidden>
                  <svg width="16" height="16" viewBox="0 0 16 16" className="fill-slate-900"><path d="M2 1l11 5.2-4.6 1.4L6.6 12z" /></svg>
                  <span className="-ml-1 mt-3 grid h-7 w-7 place-items-center rounded-full bg-pandan text-[10px] text-pandan-ink ring-2 ring-surface">BR</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
