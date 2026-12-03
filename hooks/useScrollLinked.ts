"use client";

import { useEffect, useRef } from "react";

type Mode = "pin" | "viewport";

/**
 * Menghubungkan posisi scroll ke sebuah elemen.
 *  • mode "pin"      : p = 0 → 1 selama elemen (tinggi > viewport) melewati layar
 *                      — dipakai untuk section sticky/pinned.
 *  • mode "viewport" : p = 0 saat elemen mulai masuk dari bawah, 1 saat keluar di atas.
 * Callback dipanggil di requestAnimationFrame; isinya cukup menulis CSS variable
 * sehingga tidak memicu render ulang React.
 * Jika `query` tidak cocok (mis. mobile / reduced-motion), tidak ada yang dijalankan
 * dan style inline direset, sehingga CSS kembali ke keadaan statis.
 */
export function useScrollLinked<T extends HTMLElement>(
  onFrame: (el: T, p: number) => void,
  { query, mode = "pin" }: { query?: string; mode?: Mode } = {},
) {
  const ref = useRef<T | null>(null);
  const cb = useRef(onFrame);

  useEffect(() => {
    cb.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = query ? window.matchMedia(query) : null;
    let raf = 0;
    let active = false;

    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === "pin"
          ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)))
          : Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      cb.current(el, p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };

    const start = () => {
      if (active) return;
      active = true;
      calc();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    };
    const stop = () => {
      if (!active) return;
      active = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      el.removeAttribute("style");
    };
    const sync = () => (!mq || mq.matches ? start() : stop());

    sync();
    mq?.addEventListener("change", sync);
    return () => {
      mq?.removeEventListener("change", sync);
      stop();
    };
  }, [query, mode]);

  return ref;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
