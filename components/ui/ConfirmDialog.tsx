"use client";

import { Trash2 } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Aksi yang merusak (hapus): tombol konfirmasi merah dengan ikon tong sampah. */
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Konfirmasi singkat sebelum aksi yang tidak bisa dibatalkan. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, lanjut",
  cancelLabel = "Batal",
  destructive,
  pending,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} size="sm" title={title} description={description} dismissible={!pending}>
      <div className="flex justify-end gap-2 px-6 pb-6 pt-2 sm:px-8">
        <Button type="button" variant="ghost" size="md" onClick={onCancel} disabled={pending}>
          {cancelLabel}
        </Button>
        <Button type="button" variant={destructive ? "danger" : "primary"} size="md" onClick={onConfirm} disabled={pending}>
          {destructive && <Trash2 className="h-4 w-4" aria-hidden />}
          {pending ? "Memproses" : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
