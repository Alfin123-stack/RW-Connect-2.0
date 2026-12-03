import { ChevronLeft } from "lucide-react";
import { cn } from "../../utils";

/** Bingkai jendela aplikasi (chrome ringan) untuk menampilkan UI RWConnect. */
export function AppWindow({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  action?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-slate-200 bg-surface text-left shadow-interface",
        className,
      )}>
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <i className="block h-2.5 w-2.5 rounded-full bg-slate-200" />
          <i className="block h-2.5 w-2.5 rounded-full bg-slate-200" />
          <i className="block h-2.5 w-2.5 rounded-full bg-slate-200" />
        </span>
        <span className="flex items-center gap-1 text-[12px] text-slate-700">
          <ChevronLeft className="h-3 w-3 text-slate-400" aria-hidden />
          {title}
        </span>
        {action && (
          <span className="ml-auto text-[11px] text-slate-400">{action}</span>
        )}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

export function Ring({
  value,
  size = 64,
  stroke = 4,
  color = "var(--accent)",
  track = "color-mix(in srgb, var(--accent) 20%, transparent)",
  deferred = false,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  /** true → baru terisi saat ancestor `[data-in="true"]` (mis. di dalam <Reveal>) */
  deferred?: boolean;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className={`relative shrink-0 ${deferred ? "ring-deferred" : "ring-now"}`}
      style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: track }} />
        <circle
          className="ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          style={
            {
              stroke: color,
              ["--c" as string]: c,
              ["--to" as string]: c * (1 - value / 100),
            } as React.CSSProperties
          }
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
