"use client";

import { ThumbsUp } from "lucide-react";
import { cn } from "../../utils";

interface VoteButtonProps {
  count: number;
  voted: boolean;
  onToggle: () => void;
}

/** Dukungan warga: tombol kapsul dengan hitungan serif; terisi saat sudah mendukung. */
export function VoteButton({ count, voted, onToggle }: VoteButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={voted}
      title={voted ? "Batalkan dukungan" : "Dukung aspirasi ini"}
      className={cn(
        "ml-auto inline-flex h-10 items-center gap-2.5 rounded-full border px-4 text-[15px] transition-colors duration-200",
        voted
          ? "border-slate-900 bg-slate-900 text-ink-fg"
          : "border-slate-300 text-slate-700 hover:border-slate-900 hover:text-slate-900",
      )}>
      <ThumbsUp className="h-4 w-4" aria-hidden />
      <span>{voted ? "Didukung" : "Dukung"}</span>
      <span className="border-l border-current/30 pl-2.5 font-serif text-[17px] leading-none">{count}</span>
    </button>
  );
}
