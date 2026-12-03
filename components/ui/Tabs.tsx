"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils";

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/**
 * Hook tab dengan autoplay opsional. Autoplay berhenti selamanya setelah
 * pengguna memilih tab sendiri, dan berhenti sementara saat hover/fokus.
 */
export function useTabs(count: number, autoplayMs = 0, enabled = true) {
  const [active, setActiveRaw] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userDriven, setUserDriven] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  const autoplay = enabled && autoplayMs > 0 && !userDriven && !reduced;

  useEffect(() => {
    if (!autoplay || paused) return;
    const t = setTimeout(
      () => setActiveRaw((i) => (i + 1) % count),
      autoplayMs,
    );
    return () => clearTimeout(t);
  }, [active, autoplay, paused, autoplayMs, count]);

  const setActive = useCallback((i: number) => {
    setUserDriven(true);
    setActiveRaw(i);
  }, []);

  /** pindah tanpa menghentikan autoplay (mis. hover kartu) */
  const goTo = useCallback((i: number) => setActiveRaw(i), []);

  return {
    active,
    setActive,
    goTo,
    autoplay,
    paused,
    hoverProps: {
      onMouseEnter: () => setPaused(true),
      onMouseLeave: () => setPaused(false),
      onFocus: () => setPaused(true),
      onBlur: () => setPaused(false),
    },
  };
}

interface TabBarProps {
  tabs: string[];
  active: number;
  onChange: (i: number) => void;
  /** durasi progress garis bawah (ms) bila autoplay aktif */
  progressMs?: number;
  autoplay?: boolean;
  paused?: boolean;
  tone?: "light" | "dark";
  idPrefix: string;
}

export function TabBar({
  tabs,
  active,
  onChange,
  progressMs = 0,
  autoplay = false,
  paused = false,
  tone = "light",
  idPrefix,
}: TabBarProps) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex items-end justify-between gap-4 border-b",
        dark ? "border-white/10" : "border-slate-200",
      )}>
      <div
        role="tablist"
        aria-label="Pilih fitur"
        className="scrollbar-none -mb-px flex min-w-0 overflow-x-auto">
        {tabs.map((label, i) => {
          const on = i === active;
          return (
            <button
              key={label}
              id={`${idPrefix}-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`${idPrefix}-panel`}
              onClick={() => onChange(i)}
              className={cn(
                "relative whitespace-nowrap px-4 py-3.5 text-left text-[16px] leading-tight transition-colors duration-150 first:pl-0",
                on
                  ? dark
                    ? "text-white"
                    : "text-slate-900"
                  : dark
                    ? "text-white/50 hover:text-white/80"
                    : "text-slate-400 hover:text-slate-700",
              )}>
              {label}
              <span
                aria-hidden
                className={cn(
                  "absolute bottom-0 left-0 right-0 h-px",
                  on ? "block" : "hidden",
                  dark ? "bg-surface/20" : "bg-slate-200",
                )}
              />
              {on && (
                <span
                  key={`${i}-${autoplay && !paused ? "run" : "still"}`}
                  aria-hidden
                  className={cn(
                    "absolute bottom-0 left-0 right-0 h-px",
                    dark ? "bg-surface" : "bg-slate-900",
                    autoplay && progressMs > 0 && "tab-progress",
                  )}
                  style={
                    autoplay && progressMs > 0
                      ? ({
                          ["--tab-duration" as string]: `${progressMs}ms`,
                          animationPlayState: paused ? "paused" : "running",
                        } as React.CSSProperties)
                      : undefined
                  }
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mb-2 hidden shrink-0 gap-1.5 sm:flex">
        {[
          { dir: -1, Icon: ChevronLeft, label: "Tab sebelumnya" },
          { dir: 1, Icon: ChevronRight, label: "Tab berikutnya" },
        ].map(({ dir, Icon, label }) => (
          <button
            key={dir}
            type="button"
            aria-label={label}
            onClick={() => onChange((active + dir + tabs.length) % tabs.length)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150",
              dark
                ? "bg-white/5 text-white/70 hover:bg-white/10"
                : "bg-slate-900/5 text-slate-600 hover:bg-slate-900/10",
            )}>
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}
