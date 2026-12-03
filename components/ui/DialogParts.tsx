import { X } from "lucide-react";
import { cn } from "../../utils";
import { IconButton } from "./IconButton";

/** Kepala dialog berbentuk form: judul, deskripsi singkat, tombol tutup. */
export function DialogHeader({
  title,
  titleId,
  description,
  onClose,
}: {
  title: string;
  titleId: string;
  description?: string;
  onClose: () => void;
}) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 pb-4 pt-5 sm:px-6">
      <div className="min-w-0">
        <h2 id={titleId} className="break-words font-serif text-[22px] leading-tight text-slate-900 sm:text-[26px]">
          {title}
        </h2>
        {description && <p className="mt-1 text-[15px] leading-snug text-slate-500">{description}</p>}
      </div>
      <IconButton label="Tutup" onClick={onClose} className="-mr-2 -mt-1">
        <X className="h-5 w-5" aria-hidden />
      </IconButton>
    </div>
  );
}

/** Bagian isi yang bisa digulir; kepala dan kaki dialog tetap terlihat. */
export function DialogBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6", className)}>{children}</div>;
}

/** Kaki dialog: tombol di bawah penuh lebar pada HP, di kanan mulai layar sm. */
export function DialogFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6 [&>*]:w-full sm:[&>*]:w-auto">
      {children}
    </div>
  );
}
