import { cn } from "../../utils";

/** "37/100", berubah warna saat tinggal 10% dari batas. */
export function CharCounter({ length, max, className }: { length: number; max: number; className?: string }) {
  const near = length >= max * 0.9;
  return (
    <span className={cn("text-xs tabular-nums", near ? "text-amber-700" : "text-slate-500", className)} aria-live="off">
      {length}/{max}
    </span>
  );
}
