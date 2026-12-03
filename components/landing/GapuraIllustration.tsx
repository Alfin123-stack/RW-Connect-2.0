"use client";

import { useCallback } from "react";
import { easeInOut, seg, useScrollLinked } from "../../hooks/useScrollLinked";
import { GapuraArt } from "./illustrations";

/**
 * Penutup: gapura RW. Daun gerbang membuka/menutup mengikuti posisi scroll (dua arah)
 * dan memperlihatkan jalan kampung berlampu serta matahari terbit.
 */
export function GapuraIllustration() {
  const onFrame = useCallback((el: HTMLElement, p: number) => {
    el.style.setProperty("--open", easeInOut(seg(p, 0.34, 0.62)).toFixed(4));
  }, []);
  const ref = useScrollLinked<HTMLDivElement>(onFrame, {
    mode: "viewport",
    query: "(prefers-reduced-motion: no-preference)",
  });

  return (
    <div ref={ref} className="gapura mx-auto w-full max-w-[460px] text-slate-900">
      <GapuraArt className="h-auto w-full" />
    </div>
  );
}
