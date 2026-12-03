import { cn } from "../../utils";

interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  /** Tombol aksi di kanan (kolom penuh di HP, di sisi kanan mulai sm). */
  action?: React.ReactNode;
  className?: string;
}

/** Judul halaman dashboard: judul serif, deskripsi satu kalimat, dan satu aksi opsional. */
export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="section-title break-words text-2xl leading-tight sm:text-3xl">{title}</h1>
        {description && (
          <p className="section-subtitle mt-1 max-w-2xl break-words text-sm leading-relaxed sm:text-base">{description}</p>
        )}
      </div>
      {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
    </div>
  );
}
