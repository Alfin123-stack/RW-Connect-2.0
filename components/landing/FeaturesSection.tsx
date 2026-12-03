"use client";

import { cn } from "../../utils";
import { useInView } from "../../hooks/useInView";
import { useTabs } from "../ui/Tabs";
import { SplitHeading } from "../ui/Reveal";
import { FestivalArt, BoardArt, MailboxArt } from "./illustrations";

const CARDS = [
  {
    id: "terinformasi",
    title: "Terinformasi",
    body: "Pengumuman dari pengurus RW sampai ke semua warga sebagai notifikasi, lengkap dengan kategori dan prioritas.",
    Art: BoardArt,
    active: "bg-genteng text-genteng-ink",
  },
  {
    id: "didengar",
    title: "Didengar",
    body: "Kirim aspirasi, anonim bila perlu. Warga lain bisa mendukung, pengurus menanggapi, dan statusnya bisa dipantau.",
    Art: MailboxArt,
    active: "bg-kunyit text-kunyit-ink",
  },
  {
    id: "terhubung",
    title: "Terhubung",
    body: "Satu kalender untuk rapat, kerja bakti, posyandu, dan arisan. Semua warga melihat jadwal yang sama.",
    Art: FestivalArt,
    active: "bg-pandan text-pandan-ink",
  },
] as const;

const AUTOPLAY_MS = 3800;

/**
 * Tiga kartu konsep. Kartu aktif bergantian otomatis (peach → biru → mint) saat
 * section terlihat; hover/fokus mengambil alih sementara. Ilustrasi "merakit"
 * saat kartunya aktif dan terurai saat tidak.
 */
export function FeaturesSection() {
  const [ref, seen] = useInView<HTMLElement>(0.35);
  const { active, goTo, autoplay, paused, hoverProps } = useTabs(
    CARDS.length,
    AUTOPLAY_MS,
    seen,
  );

  return (
    <section
      ref={ref}
      id="fitur"
      className="bg-bg px-5 pb-28 pt-8 md:px-12 xl:px-20"
      aria-labelledby="fitur-title">
      <div className="mx-auto max-w-stage">
        <SplitHeading
          id="fitur-title"
          text={"Tiga hal yang\ndikerjakan RWConnect"}
          className="display-chapter mx-auto max-w-[900px] text-center text-slate-900"
        />

        <ul className="mt-16 flex flex-col gap-5 lg:mt-20 lg:flex-row lg:items-end">
          {CARDS.map(({ id, title, body, Art, active: tint }, i) => {
            const on = i === active;
            return (
              <li
                key={id}
                className={cn(
                  "concept group relative flex flex-col overflow-hidden rounded-3xl p-8 lg:flex-1",
                  on
                    ? `${tint} lg:min-h-[470px] lg:grow-[1.18]`
                    : "bg-slate-100 text-slate-700 lg:min-h-[390px]",
                )}
                onMouseEnter={() => {
                  hoverProps.onMouseEnter();
                  goTo(i);
                }}
                onMouseLeave={hoverProps.onMouseLeave}
                onFocus={() => {
                  hoverProps.onFocus();
                  goTo(i);
                }}
                onBlur={hoverProps.onBlur}
                onClick={() => goTo(i)}
                tabIndex={0}
                aria-label={title}>
                <h3 className="text-[26px] font-[450] leading-[1.18] tracking-[-0.0092em]">
                  {title}
                </h3>
                <Art
                  active={on}
                  className={cn(
                    "mx-auto my-2 w-full max-w-[340px] flex-1 transition-opacity duration-700",
                    on ? "opacity-100" : "opacity-60",
                  )}
                />
                <p
                  className={cn(
                    "text-[18px] leading-[25px] transition-[opacity,max-height,transform] duration-700 ease-smooth",
                    on
                      ? "max-h-40 translate-y-0 opacity-100 delay-200"
                      : "max-h-40 opacity-100 lg:max-h-0 lg:translate-y-2 lg:opacity-0",
                  )}>
                  {body}
                </p>
                {on && autoplay && (
                  <span
                    key={`bar-${i}-${paused ? "p" : "r"}`}
                    aria-hidden
                    className="tab-progress absolute inset-x-8 bottom-4 hidden h-px bg-current opacity-40 lg:block"
                    style={
                      {
                        ["--tab-duration" as string]: `${AUTOPLAY_MS}ms`,
                        animationPlayState: paused ? "paused" : "running",
                      } as React.CSSProperties
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
