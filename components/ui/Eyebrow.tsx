import { ChevronRight } from "lucide-react";

/** Remah roti kecil di atas judul bab ("Fitur ›"). Hanya untuk penanda bagian. */
export function Eyebrow({
  children,
  tone = "dark",
}: {
  children: React.ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <p
      className={`mb-4 flex items-center gap-1 text-[15px] ${
        tone === "light" ? "text-white/80" : "text-slate-700"
      }`}>
      {children}
      <ChevronRight className="h-3.5 w-3.5 opacity-50" aria-hidden />
    </p>
  );
}
