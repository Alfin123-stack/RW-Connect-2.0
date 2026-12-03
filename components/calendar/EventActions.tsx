"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { IconButton } from "../ui/IconButton";
import { EventFormModal } from "./EventFormModal";
import { useToast } from "../../hooks/useToast";
import { deleteEvent } from "../../actions/events";
import type { CalendarEvent } from "../../types";

/** Tombol ubah & hapus satu kegiatan (hanya untuk pengurus). */
export function EventActions({ event }: { event: CalendarEvent }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const res = await deleteEvent(event.id);
      if (!res.success) {
        showToast("error", "Gagal menghapus", res.error ?? "Coba lagi.");
        return;
      }
      showToast("success", "Kegiatan dihapus", "Warga diberi tahu bahwa kegiatan dibatalkan.");
      setConfirming(false);
      router.refresh();
    });

  return (
    <>
      <span className="inline-flex items-center gap-1">
        <IconButton label={`Ubah kegiatan ${event.title}`} onClick={() => setEditing(true)}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Hapus kegiatan ${event.title}`} tone="danger" onClick={() => setConfirming(true)}>
          <Trash2 className="h-4 w-4" />
        </IconButton>
      </span>

      <EventFormModal open={editing} onClose={() => setEditing(false)} event={event} />

      <ConfirmDialog
        open={confirming}
        title="Hapus kegiatan ini?"
        description="Warga akan menerima pemberitahuan bahwa kegiatan dibatalkan. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, hapus"
        destructive
        pending={isPending}
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
