import { cn } from "../../utils";

interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "title"> {
  /** Nama aksi. Dipakai sebagai aria-label dan tooltip. */
  label: string;
  /** "danger": hover merah (hapus). */
  tone?: "neutral" | "danger";
}

/** Tombol berisi satu ikon, 40px supaya mudah diketuk. */
export function IconButton({ label, tone = "neutral", className, children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 transition-colors disabled:opacity-50",
        tone === "danger" ? "hover:bg-red-50 hover:text-red-600" : "hover:bg-slate-900/5 hover:text-slate-900",
        className,
      )}
      {...rest}>
      {children}
    </button>
  );
}
