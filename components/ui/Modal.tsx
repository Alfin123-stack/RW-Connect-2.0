"use client";

import { useId } from "react";
import { X } from "lucide-react";
import { Dialog, type DialogSize } from "./Dialog";
import { KawungBand } from "./KawungBand";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: DialogSize;
  dismissible?: boolean;
}

/** Modal berbentuk kertas: pita kawung di atas, judul serif, tombol tutup yang jelas. */
export function Modal({ open, onClose, title, description, children, size = "md", dismissible }: ModalProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} size={size} labelledBy={title ? titleId : undefined} label={title ? undefined : "Dialog"} dismissible={dismissible}>
      <KawungBand height={10} />
      {(title || description) && (
        <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-5 sm:px-8">
          <div>
            {title && (
              <h2 id={titleId} className="text-[26px] leading-tight text-slate-900">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-[15px] text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-900/5 hover:text-slate-900">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className="overflow-y-auto">{children}</div>
    </Dialog>
  );
}
