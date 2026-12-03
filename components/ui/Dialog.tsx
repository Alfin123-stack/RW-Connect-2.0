"use client";

import { useEffect, useRef } from "react";
import { cn } from "../../utils";

export type DialogSize = "sm" | "md" | "lg" | "xl";

const sizes: Record<DialogSize, string> = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
};

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  size?: DialogSize;
  /** "center": kotak di tengah. "sheet": menempel di bawah pada layar kecil, di tengah mulai layar sm. */
  placement?: "center" | "sheet";
  /** Id elemen judul (aria-labelledby). */
  labelledBy?: string;
  /** Label langsung bila tidak ada elemen judul. */
  label?: string;
  /** false: Escape dan klik di luar tidak menutup (mis. saat sedang menyimpan). */
  dismissible?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Dialog modal memakai elemen <dialog> bawaan browser (showModal).
 * Browser yang mengurus: fokus terkurung di dalam dialog, latar belakang tidak bisa
 * diklik atau di-Tab, tombol Escape, dan lapisan paling atas (di atas semua elemen lain).
 * Isi hanya dipasang saat `open`, jadi state di dalamnya ikut ter-reset saat ditutup.
 */
export function Dialog(props: DialogProps) {
  if (!props.open) return null;
  return <DialogPanel {...props} />;
}

function DialogPanel({
  onClose,
  size = "md",
  placement = "center",
  labelledBy,
  label,
  dismissible = true,
  className,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Pemanggil terbaru disimpan di ref supaya efek di bawah cukup berjalan sekali saat dibuka.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      // Kembalikan fokus ke tombol pemicu, seperti perilaku bawaan dialog.close().
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onCancel={(e) => {
        // Escape: biarkan pemanggil yang memutuskan (form bisa minta konfirmasi dulu).
        e.preventDefault();
        if (dismissible) closeRef.current();
      }}
      onClick={(e) => {
        // Klik pada latar belakang menuju elemen <dialog> itu sendiri, bukan isinya.
        if (dismissible && e.target === ref.current) closeRef.current();
      }}
      className={cn(
        "m-0 w-full max-w-none overflow-hidden border border-slate-200 bg-surface p-0 text-slate-900 shadow-floating",
        "open:flex open:flex-col backdrop:bg-slate-950/55 backdrop:backdrop-blur-xs",
        "animate-slide-up",
        placement === "sheet"
          ? "mt-auto max-h-[92dvh] rounded-t-3xl sm:m-auto sm:max-h-[88vh] sm:rounded-2xl"
          : "m-auto max-h-[92dvh] w-[calc(100%-2rem)] rounded-2xl sm:w-full",
        sizes[size],
        className,
      )}>
      {children}
    </dialog>
  );
}
