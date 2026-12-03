"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useAction } from "../../hooks/useAction";
import { useToast } from "../../hooks/useToast";
import { draftAnnouncement } from "../../actions/ai";
import { Button } from "../ui/Button";
import { TextAreaField } from "../ui/TextAreaField";

export interface AnnouncementDraft {
  title: string;
  content: string;
  category: string;
  priority: string;
}

/** Bantuan menyusun pengumuman dari poin kasar. Hasilnya hanya draf; pengurus yang memeriksa dan menerbitkan. */
export function AiDraftPanel({
  hasText,
  onDraft,
  idPrefix,
}: {
  /** Judul/isi sudah terisi: minta konfirmasi sebelum diganti. */
  hasText: boolean;
  onDraft: (draft: AnnouncementDraft) => void;
  idPrefix: string;
}) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const { run: draft, pending: busy } = useAction(draftAnnouncement, { errorTitle: "Draf belum bisa disusun" });

  async function run() {
    if (hasText && !window.confirm("Judul dan isi yang sudah ada akan diganti draf ini. Lanjutkan?")) return;
    const res = await draft(notes);
    if (!res.success) return;
    onDraft(res.data);
    setOpen(false);
    showToast("info", "Draf siap", "Baca dan lengkapi bagian [ISI: ...] sebelum menerbitkan.");
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-10 w-full items-center gap-2 text-left text-[15px] text-slate-800">
        <Sparkles className="h-4 w-4 shrink-0 text-accent" aria-hidden />
        Bantu tulis dari poin singkat
        <span className="ml-auto text-[14px] text-slate-500">{open ? "Tutup" : "Buka"}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          <TextAreaField
            id={`${idPrefix}-notes`}
            label="Poin-poinnya"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            maxLength={1500}
            counter
            placeholder="Mis.: kerja bakti Minggu 7 Des jam 7 pagi, bawa cangkul dan sapu, kumpul di pos ronda RT 04"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" size="md" onClick={run} disabled={busy || notes.trim().length < 10}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
              {busy ? "Menyusun" : "Susun pengumuman"}
            </Button>
            <span className="text-[14px] text-slate-500">Ini baru draf. Periksa dan ubah sebelum diterbitkan.</span>
          </div>
        </div>
      )}
    </div>
  );
}
