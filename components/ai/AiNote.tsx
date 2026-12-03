import { Sparkles } from "lucide-react";

/** Penanda kecil bahwa isi di dekatnya adalah SARAN AI, bukan keputusan. */
export function AiNote({ children }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-slate-500">
      <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden />
      {children ?? "Saran AI. Pengurus yang memutuskan."}
    </span>
  );
}
