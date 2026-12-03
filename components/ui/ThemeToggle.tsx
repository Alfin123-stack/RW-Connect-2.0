"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { cn } from "../../utils";

/** Tombol ganti tema terang/gelap. Ikon mengikuti tema aktif tanpa kedip (dikendalikan CSS). */
export function ThemeToggle({ className }: { className?: string }) {
  const { toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti tema terang/gelap"
      title="Ganti tema"
      className={cn(
        "relative grid h-9 w-9 place-items-center rounded-full bg-slate-900/5 text-slate-700 transition-colors duration-200 hover:bg-slate-900/10 hover:text-slate-900",
        className,
      )}>
      <Sun className="theme-icon-sun h-[18px] w-[18px]" aria-hidden />
      <Moon className="theme-icon-moon absolute h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}
