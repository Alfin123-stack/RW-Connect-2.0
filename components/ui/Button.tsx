import Link from "next/link";
import { cn } from "../../utils";

/**
 * Kapsul (pill) — bukan tombol persegi.
 * size="lg"  → 44px, padding 20px, teks 18px (aksi utama landing)
 * size="md"  → 40px, teks 14px (dashboard/form)
 * size="sm"  → 32px, padding 12px, teks 15px (navbar, kartu)
 * size="icon"→ 40x40, hanya ikon
 */
export type ButtonVariant = "primary" | "ghost" | "soft" | "white" | "text" | "danger";
export type ButtonSize = "lg" | "md" | "sm" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap font-[430] leading-none " +
  "transition-[opacity,background-color,color] duration-200 ease-smooth " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

const sizes: Record<ButtonSize, string> = {
  lg: "h-11 px-5 text-[18px]",
  md: "h-10 px-5 text-sm",
  sm: "h-8 px-3 text-[15px]",
  /** Tombol berisi satu ikon: 40px, target ketuk memadai. Wajib beri aria-label. */
  icon: "h-10 w-10 p-0 text-sm",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-slate-900 text-ink-fg hover:opacity-90 active:opacity-80",
  white: "bg-[#f1ede4] text-[#0e1716] hover:opacity-90 active:opacity-80",
  ghost:
    "bg-slate-900/5 text-slate-900 hover:bg-slate-900/10 active:bg-slate-900/15",
  soft: "bg-white/5 text-white hover:bg-white/10 active:bg-white/15",
  text: "text-slate-900 hover:opacity-70 px-3",
  danger: "bg-red-600 text-white hover:opacity-90 active:opacity-80",
};

function buttonClasses({
  variant = "primary",
  size = "lg",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(base, sizes[size], variants[variant], className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant,
  size,
  className,
  children,
  ...rest
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClasses({ variant, size, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  href,
  ...rest
}: CommonProps & { href: string } & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "href"
  >) {
  return (
    <Link
      href={href}
      className={buttonClasses({ variant, size, className })}
      {...rest}>
      {children}
    </Link>
  );
}
