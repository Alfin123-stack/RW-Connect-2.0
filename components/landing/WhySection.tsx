"use client";

import { ArrowRight, Bell, Calendar, Lock, Megaphone, MessageSquareHeart, Shield, UserCog, Users, BarChart3 } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { Eyebrow } from "../ui/Eyebrow";
import { TabBar, useTabs } from "../ui/Tabs";
import { Reveal, SplitHeading } from "../ui/Reveal";
import { useInView } from "../../hooks/useInView";
import { BrandMark } from "../ui/BrandLogo";

const TABS = [
  { label: "Satu sumber", focus: "semua", desc: "Pengurus mengumumkan sekali. Semua warga menerimanya sesuai perannya, tanpa menyalin pesan ke banyak grup." },
  { label: "Peran", focus: "peran", desc: "Warga, Ketua RT, Ketua RW, dan admin punya hak akses yang berbeda, jadi tiap orang hanya melihat dan mengubah yang menjadi tugasnya." },
  { label: "Notifikasi", focus: "notifikasi", desc: "Pengumuman baru dan perubahan status aspirasi muncul sebagai notifikasi." },
  { label: "Keamanan", focus: "keamanan", desc: "Tiap warga hanya bisa melihat data yang memang boleh ia lihat." },
] as const;

const FEATURES = [
  { Icon: Users, title: "Hak akses per peran", body: "Warga, Ketua RT, Ketua RW, dan admin punya batas akses yang jelas." },
  { Icon: Bell, title: "Notifikasi", body: "Pengumuman baru muncul di notifikasi. Email dikirim bagi warga yang mengaktifkannya." },
  { Icon: Lock, title: "Akses data dibatasi", body: "Nomor HP dan alamat hanya terlihat oleh Ketua RT dan pengurus RW." },
  { Icon: Shield, title: "Aspirasi anonim", body: "Warga bisa memilih mengirim tanpa menampilkan nama." },
] as const;

const SOURCES = [
  { Icon: Users, label: "Warga" },
  { Icon: UserCog, label: "Ketua RW" },
  { Icon: Shield, label: "Admin" },
] as const;

const OUTPUTS = [
  { Icon: Megaphone, label: "Pengumuman" },
  { Icon: Calendar, label: "Kalender" },
  { Icon: MessageSquareHeart, label: "Aspirasi" },
  { Icon: BarChart3, label: "Laporan" },
  { Icon: Bell, label: "Notifikasi" },
] as const;

function Diagram({ focus }: { focus: string }) {
  return (
    <div
      data-focus={focus}
      className="atmosphere-night relative overflow-hidden rounded-3xl border border-white/[0.06] bg-night-panel p-6 sm:p-10 lg:p-14"
      aria-hidden>
      <svg
        className="absolute inset-0 hidden h-full w-full lg:block"
        viewBox="0 0 1000 440"
        preserveAspectRatio="none"
        fill="none">
        {[110, 220, 330].map((y) => (
          <path key={`l${y}`} d={`M170 ${y} C 300 ${y}, 300 220, 380 220`} stroke="rgba(255,255,255,0.32)" className="flow" strokeLinecap="round" />
        ))}
        {[80, 150, 220, 290, 360].map((y) => (
          <path key={`r${y}`} d={`M620 220 C 700 220, 700 ${y}, 800 ${y}`} stroke="rgba(255,255,255,0.32)" className="flow" strokeLinecap="round" />
        ))}
      </svg>

      <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1.35fr_1fr]">
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:justify-self-start">
          {SOURCES.map(({ Icon, label }) => (
            <li key={label} className="dg-item dg-src flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2.5 text-[14px] text-white/90">
              <Icon className="h-4 w-4 text-white/60" />
              {label}
            </li>
          ))}
        </ul>

        <div className="dg-item dg-core rounded-3xl border border-white/10 bg-white/[0.08] p-5 shadow-floating sm:p-6">
          <p className="flex items-center gap-2 text-[15px] text-white">
            <BrandMark className="h-4 w-4" /> RWConnect
          </p>
          <p className="mt-1 text-[14px] text-white/50">Papan informasi warga RW</p>
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center text-[13px] text-white/70">
            Satu sumber informasi
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5 text-center text-[13px] text-white/70">
            {[
              ["Peran", "dg-peran"],
              ["Notifikasi", "dg-notif"],
              ["Akses", "dg-akses"],
            ].map(([x, c]) => (
              <span key={x} className={`dg-item ${c} rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4`}>
                {x}
              </span>
            ))}
          </div>
        </div>

        <ul className="dg-item dg-out rounded-2xl border border-white/10 bg-white/[0.06] p-4 lg:justify-self-end lg:min-w-[190px]">
          {OUTPUTS.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-3 py-2 text-[14px] text-white/80">
              <Icon className="h-4 w-4 text-white/50" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Bab gelap: "Satu sumber, bukan grup chat". */
export function WhySection() {
  const [secRef, seen] = useInView<HTMLElement>(0.3);
  const { active, setActive, autoplay, paused, hoverProps } = useTabs(
    TABS.length,
    5500,
    seen,
  );

  return (
    <section
      ref={secRef}
      id="kenapa"
      className="bg-night px-5 py-28 text-[#f1ede4] md:px-12 xl:px-20"
      aria-labelledby="kenapa-title">
      <div className="mx-auto max-w-stage" {...hoverProps}>
        <Reveal y={14}>
          <Eyebrow tone="light">Cara kerja</Eyebrow>
        </Reveal>
        <SplitHeading
          id="kenapa-title"
          text={"Satu papan untuk\nsemua info RW"}
          className="display-split max-w-[760px] text-[#f1ede4]"
        />
        <Reveal as="p" delay={250} className="mt-4 max-w-[480px] text-lead text-[#a9b3ac]">
          Pengumuman, kegiatan, dan aspirasi dikelola di satu tempat, jadi
          info tidak tersebar di banyak grup chat.
        </Reveal>
        <Reveal delay={380} className="mt-8">
          <ButtonLink href="/register" variant="soft" size="md" className="arrow-nudge">
            Daftar gratis
            <ArrowRight className="h-4 w-4 opacity-60" aria-hidden />
          </ButtonLink>
        </Reveal>

        <div className="mt-20">
          <TabBar
            idPrefix="kenapa"
            tabs={TABS.map((t) => t.label)}
            active={active}
            onChange={setActive}
            tone="dark"
            autoplay={autoplay}
            paused={paused}
            progressMs={5500}
          />
          <div id="kenapa-panel" role="tabpanel" aria-labelledby={`kenapa-tab-${active}`}>
            <p key={active} className="swap mt-8 max-w-[480px] text-[18px] leading-[1.45] text-[#a9b3ac]">
              {TABS[active].desc}
            </p>
          </div>
          <Reveal className="mt-12" y={50} scale={0.97}>
            <Diagram focus={TABS[active].focus} />
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {FEATURES.map(({ Icon, title, body }, i) => (
            <Reveal as="li" key={title} delay={i * 110} y={22} className="flex gap-4">
              <Icon className="mt-0.5 h-6 w-6 shrink-0 text-white/80" strokeWidth={1.5} aria-hidden />
              <div>
                <h3 className="text-[18px] text-white">{title}</h3>
                <p className="mt-1 text-[16px] leading-[1.5] text-[#a9b3ac]">{body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
