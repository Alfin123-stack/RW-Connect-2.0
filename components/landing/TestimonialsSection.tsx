"use client";

import { ArrowRight } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { Eyebrow } from "../ui/Eyebrow";
import { Reveal } from "../ui/Reveal";
import { useTabs } from "../ui/Tabs";
import { useInView } from "../../hooks/useInView";
import { TESTIMONIALS } from "../../constants";
import { cn } from "../../utils";
import { KampungScene } from "./illustrations";

const AUTOPLAY_MS = 6500;
// gerak kamera pelan per cerita (Ken Burns)
const CAMERA = [
  { x: -3, y: 2, s: 1.14 },
  { x: 3, y: -2, s: 1.2 },
  { x: 0, y: 3, s: 1.12 },
] as const;

/** Band biru bubuk: kutipan serif, selector berputar otomatis, gambar monokrom bergerak pelan. */
export function TestimonialsSection() {
  const [ref, seen] = useInView<HTMLElement>(0.3);
  const { active: i, setActive, autoplay, paused, hoverProps } = useTabs(
    TESTIMONIALS.length,
    AUTOPLAY_MS,
    seen,
  );
  const t = TESTIMONIALS[i];
  const cam = CAMERA[i];

  return (
    <section
      ref={ref}
      className="bg-kunyit px-5 py-24 md:px-12 lg:py-28 xl:px-20"
      aria-labelledby="cerita-title">
      <div
        className="mx-auto grid max-w-stage items-center gap-12 lg:grid-cols-[1fr_minmax(0,500px)] lg:gap-20"
        {...hoverProps}>
        <div>
          <Reveal y={14}>
            <Eyebrow>Contoh pemakaian</Eyebrow>
          </Reveal>
          <h2 id="cerita-title" className="sr-only">
            Contoh pemakaian
          </h2>
          <div key={i} className="swap min-h-[200px] max-w-[560px]">
            <blockquote className="display-quote text-slate-900">{t.quote}</blockquote>
            <p className="mt-5 text-[18px] text-slate-500">
              {t.name} · {t.role}
            </p>
          </div>

          <Reveal delay={150} className="mt-10 flex flex-wrap items-center gap-4">
            <ButtonLink href="/register" variant="primary" size="lg" className="arrow-nudge">
              Daftar gratis
              <ArrowRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="#fitur" variant="text" size="lg">
              Lihat fitur
            </ButtonLink>
          </Reveal>

          <div
            role="tablist"
            aria-label="Pilih contoh"
            className="mt-10 flex max-w-[520px] gap-6 border-t border-slate-900/10">
            {TESTIMONIALS.map((x, idx) => (
              <button
                key={x.name}
                type="button"
                role="tab"
                aria-selected={idx === i}
                onClick={() => setActive(idx)}
                className={cn(
                  "relative pt-4 text-left text-[15px] transition-colors duration-300",
                  idx === i ? "text-slate-900" : "text-slate-500 hover:text-slate-800",
                )}>
                {idx === i && (
                  <span
                    key={`${idx}-${paused ? "p" : "r"}`}
                    aria-hidden
                    className={cn(
                      "absolute -top-px left-0 right-0 h-px bg-slate-900",
                      autoplay && "tab-progress",
                    )}
                    style={
                      {
                        ["--tab-duration" as string]: `${AUTOPLAY_MS}ms`,
                        animationPlayState: paused ? "paused" : "running",
                      } as React.CSSProperties
                    }
                  />
                )}
                {x.name}
                <span className="block text-[12px] text-slate-500">{x.role}</span>
              </button>
            ))}
          </div>
        </div>

        <Reveal scale={0.96} y={40} className="overflow-hidden rounded-3xl lg:aspect-[1/1.12]">
          <div
            className="h-full min-h-[320px] w-full"
            style={{
              transform: `scale(${cam.s}) translate(${cam.x}%, ${cam.y}%)`,
              transition: "transform 6.5s cubic-bezier(0.22,1,0.36,1)",
            }}>
            <KampungScene className="h-full min-h-[320px] w-full" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
