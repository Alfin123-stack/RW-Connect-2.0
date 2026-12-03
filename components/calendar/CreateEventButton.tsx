"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../ui/Button";
import { EventFormModal } from "./EventFormModal";

/** Tombol "Tambah kegiatan" — hanya dirender untuk admin/ketua RW. */
export function CreateEventButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden />
        Tambah kegiatan
      </Button>
      <EventFormModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
