import { useId } from "react";

/** Pita batik kawung tipis — penanda "kertas balai" di kartu, kertas formulir, dan modal. */
export function KawungBand({ className, height = 12 }: { className?: string; height?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width="100%"
      height={height}
      className={className}
      aria-hidden
      preserveAspectRatio="none"
      style={{ color: "var(--accent)", opacity: 0.55, display: "block" }}>
      <defs>
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.9">
            <circle cx="0" cy="0" r="8" />
            <circle cx="16" cy="0" r="8" />
            <circle cx="0" cy="16" r="8" />
            <circle cx="16" cy="16" r="8" />
            <circle cx="8" cy="8" r="8" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
