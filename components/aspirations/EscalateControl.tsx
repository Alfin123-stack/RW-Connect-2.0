"use client";

import { useState, useTransition } from "react";
import { CornerUpRight } from "lucide-react";
import { useToast } from "../../hooks/useToast";
import { clearAspirationEscalation, escalateAspiration } from "../../actions/aspirations";
import { formatRelativeTime } from "../../utils";
import { Button } from "../ui/Button";
import { CapStatus } from "../ui/CapStatus";
import { TextAreaField } from "../ui/TextAreaField";

interface EscalateControlProps {
  aspirationId: string;
  escalatedAt?: string | null;
  /** Catatan dari Ketua RT; hanya terisi untuk pengurus */
  note?: string | null;
  /** Boleh mengelola aspirasi ini (pengurus RW, atau Ketua RT pada RT-nya) */
  canManage: boolean;
  /** Peran pemakai: Ketua RT meneruskan, pengurus RW menandai sudah ditangani */
  viewerRole?: string | null;
}

/** Tanda "diteruskan ke RW" untuk semua orang; tombolnya hanya untuk pengurus yang berwenang. */
export function EscalateControl({ aspirationId, escalatedAt, note, canManage, viewerRole }: EscalateControlProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();

  const send = () => {
    startTransition(async () => {
      const res = await escalateAspiration(aspirationId, text);
      if (!res.success) return showToast("error", "Belum bisa diteruskan", res.error ?? "Coba lagi.");
      showToast("success", "Diteruskan ke pengurus RW", "Pengurus RW dan penulis aspirasi diberi tahu.");
      setOpen(false);
      setText("");
    });
  };

  const clear = () => {
    startTransition(async () => {
      const res = await clearAspirationEscalation(aspirationId);
      if (!res.success) return showToast("error", "Belum berhasil", res.error ?? "Coba lagi.");
      showToast("success", viewerRole === "ketua_rt" ? "Penerusan ditarik" : "Ditandai sudah ditangani", "Tanda diteruskan sudah dicabut.");
    });
  };

  if (escalatedAt) {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-slate-600">
        <CapStatus tone="diproses" tilt={false}>Diteruskan ke RW</CapStatus>
        <span>{formatRelativeTime(escalatedAt)}</span>
        {note && <span className="basis-full text-[15px] text-slate-700">Catatan Ketua RT: {note}</span>}
        {canManage && (
          <button
            type="button"
            onClick={clear}
            disabled={pending}
            className="h-8 rounded-full border border-slate-300 px-4 text-[14px] text-slate-700 hover:border-slate-900 disabled:opacity-50">
            {viewerRole === "ketua_rt" ? "Tarik kembali" : "Tandai sudah ditangani"}
          </button>
        )}
      </div>
    );
  }

  if (!canManage || viewerRole !== "ketua_rt") return null;

  return (
    <div className="mt-4">
      {!open ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
          <CornerUpRight className="h-4 w-4" aria-hidden /> Teruskan ke RW
        </Button>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4">
          <TextAreaField
            label="Catatan untuk pengurus RW"
            optional
            rows={3}
            maxLength={500}
            counter
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mis. perlu dana atau izin dari RW, sudah dicoba diselesaikan di RT."
          />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={send} disabled={pending}>Teruskan</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={pending}>Batal</Button>
          </div>
        </div>
      )}
    </div>
  );
}
