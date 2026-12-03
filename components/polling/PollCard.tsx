"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { CapStatus } from "../ui/CapStatus";
import { Button } from "../ui/Button";
import { useToast } from "../../hooks/useToast";
import { useViewer } from "../../contexts/ViewerContext";
import { closePoll, deletePoll, votePoll } from "../../actions/polls";
import { canManageRt, cn, formatDateTimeShort, formatRT, normalizeRT } from "../../utils";
import type { Poll } from "../../types";

/** Satu polling: pilih jawaban selama masih dibuka, lalu lihat hasilnya. */
export function PollCard({ poll }: { poll: Poll }) {
  const router = useRouter();
  const { showToast } = useToast();
  const viewer = useViewer();
  const [choice, setChoice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"delete" | null>(null);
  const [pending, startTransition] = useTransition();

  const [now] = useState(() => Date.now());
  const ended = poll.is_closed || Date.parse(poll.closes_at) <= now;
  const voted = !!poll.my_option_id;
  const showResult = ended || voted || canManageRt(viewer, poll.rt_number);
  const total = poll.options.reduce((n, o) => n + o.votes, 0);
  const canManage = canManageRt(viewer, poll.rt_number);
  // Memberi suara hanya untuk polling seluruh RW atau polling di RT sendiri (pengurus RW melihat hasil RT lain tanpa memilih)
  const eligible = !poll.rt_number || normalizeRT(poll.rt_number) === viewer.rt;
  const canVote = !ended && !voted && eligible;

  const submit = () => {
    if (!choice) return;
    startTransition(async () => {
      const res = await votePoll(poll.id, choice);
      if (!res.success) return showToast("error", "Suara belum terkirim", res.error ?? "Coba lagi.");
      showToast("success", "Suaramu tercatat", "Terima kasih sudah ikut memilih.");
      router.refresh();
    });
  };

  const close = () =>
    startTransition(async () => {
      const res = await closePoll(poll.id);
      if (!res.success) return showToast("error", "Belum bisa ditutup", res.error ?? "Coba lagi.");
      showToast("success", "Polling ditutup", "Hasil akhir sudah bisa dilihat semua orang.");
      router.refresh();
    });

  const remove = () =>
    startTransition(async () => {
      const res = await deletePoll(poll.id);
      if (!res.success) return showToast("error", "Belum bisa dihapus", res.error ?? "Coba lagi.");
      showToast("success", "Polling dihapus");
      setConfirm(null);
      router.refresh();
    });

  return (
    <article className="rounded-2xl border border-slate-200 bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-slate-500">
        <CapStatus tone={ended ? "netral" : "diproses"} tilt={false}>{ended ? "Ditutup" : "Dibuka"}</CapStatus>
        <span>{poll.rt_number ? formatRT(poll.rt_number) : "Seluruh RW"}</span>
        <span aria-hidden>·</span>
        <span>{ended ? "ditutup" : "sampai"} {formatDateTimeShort(poll.closes_at)}</span>
        {canManage && (
          <span className="ml-auto flex items-center gap-2">
            {!ended && (
              <button type="button" onClick={close} disabled={pending} className="h-8 rounded-full border border-slate-300 px-4 text-[14px] text-slate-700 hover:border-slate-900 disabled:opacity-50">
                Tutup sekarang
              </button>
            )}
            <button type="button" aria-label="Hapus polling" onClick={() => setConfirm("delete")} className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:text-red-700">
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </span>
        )}
      </div>

      <h3 className="mt-3 break-words font-serif text-[24px] font-normal leading-[1.25] text-slate-900 sm:text-[28px]">{poll.title}</h3>
      {poll.description && <p className="mt-2 max-w-[68ch] whitespace-pre-wrap text-[16px] leading-[1.6] text-slate-600">{poll.description}</p>}

      <ul className="mt-5 space-y-2.5">
        {poll.options.map((o) => {
          const pct = total ? Math.round((o.votes / total) * 100) : 0;
          const mine = poll.my_option_id === o.id;
          return (
            <li key={o.id}>
              {showResult && !canVote ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200 px-4 py-3">
                  <span aria-hidden className={cn("absolute inset-y-0 left-0", mine ? "bg-accent/25" : "bg-slate-900/[0.06]")} style={{ width: `${pct}%` }} />
                  <span className="relative flex items-center gap-3 text-[16px] text-slate-900">
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      {mine && <Check className="h-4 w-4 shrink-0 text-accent" aria-label="Pilihanmu" />}
                      <span className="break-words">{o.label}</span>
                    </span>
                    <span className="shrink-0 text-[15px] text-slate-600">{o.votes} suara · {pct}%</span>
                  </span>
                </div>
              ) : (
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[16px] text-slate-900 transition-colors", choice === o.id ? "border-slate-900" : "border-slate-300 hover:border-slate-900")}>
                  <input type="radio" name={`poll-${poll.id}`} checked={choice === o.id} onChange={() => setChoice(o.id)} className="h-4 w-4 accent-[var(--color-accent)]" />
                  <span className="break-words">{o.label}</span>
                </label>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px] text-slate-500">
        {canVote && <Button type="button" size="md" onClick={submit} disabled={!choice || pending}>{pending ? "Mengirim…" : "Kirim suara"}</Button>}
        <span className="flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" aria-hidden /> Suara rahasia
        </span>
        {showResult && !canVote && <span>{total} suara masuk</span>}
        {voted && !ended && <span>Kamu sudah memilih</span>}
        {!ended && !voted && !eligible && <span>Polling ini untuk RT lain</span>}
      </div>

      <ConfirmDialog open={confirm === "delete"} title="Hapus polling ini?" description="Pertanyaan, pilihan, dan semua suaranya ikut terhapus. Tindakan ini tidak bisa dibatalkan." confirmLabel="Ya, hapus" destructive pending={pending} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </article>
  );
}
