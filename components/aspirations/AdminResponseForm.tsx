"use client";

import { useState } from "react";
import { Loader2, MessageSquareReply, Pencil, Send, Sparkles, Trash2, X } from "lucide-react";
import { useAction } from "../../hooks/useAction";
import { useToast } from "../../hooks/useToast";
import { formatDateTimeShort } from "../../utils";
import { respondAspiration, deleteAdminResponse } from "../../actions/aspirations";
import { draftAspirationResponse } from "../../actions/ai";
import { useAspirations } from "../../contexts/AspirationContext";
import { useAiEnabled } from "../../contexts/AiContext";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { TextAreaField } from "../ui/TextAreaField";

const MAX = 1000;

interface AdminResponseFormProps {
  aspirationId: string;
  currentResponse?: string | null;
  currentResponseAt?: string | null;
  /** Status aspirasi saat ini: menentukan nada draf (tolak / selesai / tanggapi). */
  status?: string;
}

export function AdminResponseForm({ aspirationId, currentResponse, currentResponseAt, status }: AdminResponseFormProps) {
  const { showToast } = useToast();
  const aiEnabled = useAiEnabled();
  const { optimisticUpdateResponse, startAddTransition } = useAspirations();

  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState(currentResponse ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const drafting = useAction(draftAspirationResponse, { errorTitle: "Draf belum bisa disusun" });
  const deleting = useAction(deleteAdminResponse);

  const hasResponse = !!currentResponse;

  function open() {
    setText(currentResponse ?? "");
    setError(null);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
    setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return setError("Tanggapan tidak boleh kosong");
    if (trimmed.length > MAX) return setError(`Tanggapan maksimal ${MAX} karakter`);

    setIsPending(true);
    setError(null);
    close();

    // Di dalam transisi: tanggapan langsung tampil, dan kembali sendiri bila server menolak.
    startAddTransition(async () => {
      optimisticUpdateResponse?.(aspirationId, trimmed);
      const result = await respondAspiration(aspirationId, trimmed);
      setIsPending(false);
      if (!result.success) {
        setError(result.error ?? result.fieldErrors?.admin_response ?? "Tanggapan belum tersimpan.");
        setIsOpen(true);
        showToast("error", "Tanggapan belum tersimpan", result.error ?? "Coba kirim lagi.");
        return;
      }
      showToast("success", "Tanggapan terkirim", "Warga bisa membacanya di aspirasi ini.");
    });
  }

  async function draft() {
    if (text.trim() && !window.confirm("Teks yang sudah kamu tulis akan diganti draf ini. Lanjut?")) return;
    const intent = status === "ditolak" ? "tolak" : status === "selesai" ? "selesai" : "tanggapi";
    const res = await drafting.run(aspirationId, intent);
    if (!res.success) return;
    setText(res.data.text);
    setError(null);
    showToast("info", "Draf siap", "Baca dan sesuaikan dulu sebelum dikirim.");
  }

  function remove() {
    startAddTransition(async () => {
      optimisticUpdateResponse?.(aspirationId, null);
      const result = await deleting.run(aspirationId);
      if (!result.success) {
        showToast("error", "Tanggapan belum terhapus", result.error ?? "Coba lagi.");
        return;
      }
      setText("");
      showToast("success", "Tanggapan dihapus", "Tanggapan ini tidak lagi tampil ke warga.");
    });
  }

  return (
    <div className="mt-3 w-full min-w-0">
      {hasResponse && !isOpen && (
        <div className="w-full min-w-0 border-l-[3px] border-accent py-1 pl-4">
          <div className="flex items-start justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1.5 text-[14px] text-slate-500">
              <MessageSquareReply className="h-4 w-4 shrink-0 text-slate-700" aria-hidden />
              <span className="truncate">Tanggapan pengurus</span>
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <IconButton label="Ubah tanggapan" onClick={open}>
                <Pencil className="h-4 w-4" aria-hidden />
              </IconButton>
              <IconButton label="Hapus tanggapan" tone="danger" onClick={remove} disabled={deleting.pending}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </IconButton>
            </div>
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words text-[16px] leading-relaxed text-slate-800">{currentResponse}</p>
          {currentResponseAt && <p className="mt-2 text-[13px] text-slate-500">{formatDateTimeShort(currentResponseAt)}</p>}
        </div>
      )}

      {!hasResponse && !isOpen && (
        <Button type="button" variant="ghost" size="md" onClick={open}>
          <MessageSquareReply className="h-4 w-4 shrink-0" aria-hidden />
          Tulis tanggapan
        </Button>
      )}

      {isOpen && (
        <form onSubmit={submit} noValidate className="w-full min-w-0 animate-slide-up space-y-3 rounded-2xl border border-slate-300 bg-slate-50 p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[14px] text-slate-500">
              <MessageSquareReply className="h-4 w-4 shrink-0 text-slate-700" aria-hidden />
              {hasResponse ? "Ubah tanggapan pengurus" : "Tulis tanggapan pengurus"}
            </p>
            <IconButton label="Tutup" onClick={close} className="-mr-2 -mt-2">
              <X className="h-4 w-4" aria-hidden />
            </IconButton>
          </div>

          <TextAreaField
            label="Tanggapan untuk warga"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            rows={5}
            maxLength={MAX}
            counter
            error={error ?? undefined}
            placeholder="Tulis tanggapan atau tindak lanjut untuk warga"
            autoFocus
          />

          {aiEnabled && (
            <Button type="button" variant="ghost" size="md" onClick={draft} disabled={drafting.pending}>
              {drafting.pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4 text-accent" aria-hidden />}
              {drafting.pending ? "Menyusun draf" : "Buat draf dengan AI"}
            </Button>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">
            <Button type="button" variant="ghost" size="md" onClick={close}>
              Batal
            </Button>
            <Button type="submit" size="md" disabled={isPending || !text.trim()}>
              <Send className="h-4 w-4 shrink-0" aria-hidden />
              {isPending ? "Menyimpan" : hasResponse ? "Simpan perubahan" : "Kirim tanggapan"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
