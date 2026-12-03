import { cn } from "../../utils";

export type CapTone = "baru" | "diproses" | "selesai" | "ditolak" | "penting" | "netral";

const TONE: Record<CapTone, string> = {
  baru: "text-amber-700",
  diproses: "text-blue-700",
  selesai: "text-emerald-700",
  ditolak: "text-red-700",
  penting: "text-red-700",
  netral: "text-slate-600",
};

/** Status berbentuk cap/stempel (kotak, huruf kapital kecil, sedikit miring) — pengganti chip berwarna. */
export function CapStatus({
  tone = "netral",
  children,
  className,
  tilt = true,
}: {
  tone?: CapTone;
  children: React.ReactNode;
  className?: string;
  tilt?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[5px] border-[1.5px] border-current px-2 py-[1px] text-xs font-medium uppercase tracking-[0.1em]",
        tilt && "-rotate-2",
        TONE[tone],
        className,
      )}>
      {children}
    </span>
  );
}
