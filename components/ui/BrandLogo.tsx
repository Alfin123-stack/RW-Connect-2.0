interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  /** "dark" = teks ink (latar terang), "light" = teks putih (latar gelap) */
  tone?: "dark" | "light";
  /** Sembunyikan wordmark, tampilkan simbol saja */
  markOnly?: boolean;
}

/** Simbol: rumah bergaris dengan pintu terbuka — metafora "ambang" RWConnect */
export function BrandMark({
  className = "w-6 h-6",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden>
      <path d="M3.5 11.2 12 4l8.5 7.2" />
      <path d="M5.8 9.6V20h12.4V9.6" />
      <path d="M10 20v-5.2l3.6-1.1V20" />
      <path d="M19.5 4.5v.01M17.2 2.8v.01" strokeWidth="2" />
    </svg>
  );
}

export function BrandLogo({
  size = "md",
  tone = "dark",
  markOnly = false,
}: BrandLogoProps) {
  const icon = size === "sm" ? "w-5 h-5" : size === "lg" ? "w-8 h-8" : "w-6 h-6";
  const text =
    size === "sm" ? "text-[17px]" : size === "lg" ? "text-2xl" : "text-xl";
  const color = tone === "light" ? "text-white" : "text-slate-900";

  return (
    <span className={`inline-flex items-center gap-2.5 ${color}`}>
      <BrandMark className={icon} />
      {!markOnly && (
        <span className={`font-sans font-[500] tracking-tight ${text}`}>
          RWConnect
        </span>
      )}
    </span>
  );
}
