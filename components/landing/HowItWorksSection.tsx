"use client";

import { ArrowRight } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal, SplitHeading } from "../ui/Reveal";
import { useInView } from "../../hooks/useInView";
import { TabBar, useTabs } from "../ui/Tabs";
import { AppWindow } from "./AppWindow";
import {
  AnnouncementsMock,
  AspirationsMock,
  CalendarMock,
  ReportsMock,
} from "./ProductMocks";

const TABS = [
  {
    label: "Pengumuman",
    title: "Pengumuman",
    desc: "Kabar dari pengurus RW masuk ke semua warga, dengan kategori, prioritas, dan pin untuk yang paling penting.",
    Mock: AnnouncementsMock,
  },
  {
    label: "Kalender",
    title: "Kalender kegiatan",
    desc: "Rapat, kerja bakti, posyandu, dan arisan ada di satu kalender.",
    Mock: CalendarMock,
  },
  {
    label: "Aspirasi",
    title: "Aspirasi & laporan",
    desc: "Warga menyampaikan masalah, saling mendukung, dan memantau penanganannya dari baru sampai selesai.",
    Mock: AspirationsMock,
  },
  {
    label: "Laporan",
    title: "Statistik",
    desc: "Pengurus melihat ringkasan data dan tingkat penyelesaian untuk menentukan prioritas.",
    Mock: ReportsMock,
  },
] as const;

const AUTOPLAY_MS = 7000;

export function HowItWorksSection() {
  const [secRef, seen] = useInView<HTMLElement>(0.3);
  const { active, setActive, autoplay, paused, hoverProps } = useTabs(
    TABS.length,
    AUTOPLAY_MS,
    seen,
  );
  const tab = TABS[active];
  const Mock = tab.Mock;

  return (
    <section
      ref={secRef}
      id="cara-kerja"
      className="relative overflow-hidden bg-slate-50 px-5 py-28 md:px-12 xl:px-20"
      aria-labelledby="cara-kerja-title">
      <div className="atmosphere-lilac opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-stage" {...hoverProps}>
        <Reveal y={14}>
          <Eyebrow>Fitur</Eyebrow>
        </Reveal>
        <SplitHeading
          id="cara-kerja-title"
          text="Dari pengumuman sampai laporan"
          className="display-split text-slate-900"
        />
        <Reveal as="p" delay={250} className="mt-4 max-w-[440px] text-lead text-slate-500">
          Pengurus menulis pengumuman dan jadwal. Warga membacanya, lalu
          mengirim aspirasi yang dijawab pengurus.
        </Reveal>
        <Reveal delay={380} className="mt-8">
          <ButtonLink href="/register" variant="ghost" size="md" className="arrow-nudge">
            Daftar gratis
            <ArrowRight className="h-4 w-4 opacity-60" aria-hidden />
          </ButtonLink>
        </Reveal>

        <Reveal className="mt-20" y={36}>
          <TabBar
            idPrefix="produk"
            tabs={TABS.map((t) => t.label)}
            active={active}
            onChange={setActive}
            autoplay={autoplay}
            paused={paused}
            progressMs={AUTOPLAY_MS}
          />
          <div
            id="produk-panel"
            role="tabpanel"
            aria-labelledby={`produk-tab-${active}`}>
            <p key={`d${active}`} className="swap mt-8 max-w-[460px] text-[18px] leading-[1.45] text-slate-700">
              {tab.desc}
            </p>
            <div key={active} className="swap mt-10">
              <Reveal y={50} scale={0.96} delay={150}>
                <AppWindow
                  title={tab.title}
                  className="mx-auto max-w-[960px]"
                  action="Data contoh">
                  <Mock />
                </AppWindow>
              </Reveal>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
