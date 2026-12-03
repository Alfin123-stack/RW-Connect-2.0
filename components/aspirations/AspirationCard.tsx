"use client";

import Link from "next/link";
import Image from "next/image";
import { Check, ChevronDown, EyeOff, Trash2 } from "lucide-react";
import { formatDateLong, formatRelativeTime, formatRT, cn } from "../../utils";
import { ASPIRATION_CATEGORIES } from "../../constants";
import { EscalateControl } from "./EscalateControl";
import { AdminResponseForm } from "./AdminResponseForm";
import { AspirationAiPanel } from "./AspirationAiPanel";
import { VoteButton } from "./VoteButton";
import { CapStatus, type CapTone } from "../ui/CapStatus";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { IconButton } from "../ui/IconButton";
import { EditAspirationButton } from "./EditAspirationButton";
import type { Aspiration, AspirationStatus } from "../../types";

const STATUS_OPTIONS: { value: AspirationStatus; label: string }[] = [
  { value: "baru", label: "Baru" },
  { value: "diproses", label: "Diproses" },
  { value: "selesai", label: "Selesai" },
  { value: "ditolak", label: "Ditolak" },
];
const JOURNEY: AspirationStatus[] = ["baru", "diproses", "selesai"];

interface AspirationCardProps {
  asp: Aspiration;
  index: number;
  /** Boleh mengelola aspirasi ini: pengurus RW, atau Ketua RT pada aspirasi di RT-nya */
  canManage: boolean;
  /** Hanya pengurus RW yang boleh menghapus */
  canDelete: boolean;
  viewerRole?: string | null;
  isStatusPending: boolean;
  currentUserId?: string;
  voted: boolean;
  confirmId: string | null;
  onToggleVote: (id: string) => void;
  onStatusChange: (id: string, status: AspirationStatus) => void;
  onAskConfirm: (id: string) => void;
  onCancelConfirm: () => void;
  onDelete: (id: string) => void;
}

/** Perjalanan status mini: baru → diproses → selesai (sama dengan yang tampil di landing). */
function Journey({ status }: { status: AspirationStatus }) {
  const at = JOURNEY.indexOf(status);
  return (
    <ol className="flex w-full items-center text-[13px]" aria-label={`Status: ${status}`}>
      {JOURNEY.map((s, i) => {
        const done = i <= at;
        return (
          <li key={s} className={cn("flex items-center", i < JOURNEY.length - 1 && "flex-1")}>
            <span className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <span className={cn("grid h-[18px] w-[18px] place-items-center rounded-full border", done ? "border-accent bg-accent text-ink-fg" : "border-slate-300 text-transparent")}>
                <Check className="h-3 w-3" aria-hidden />
              </span>
              <span className={done ? "text-slate-900" : "text-slate-500"}>{STATUS_OPTIONS[i].label}</span>
            </span>
            {i < JOURNEY.length - 1 && <span aria-hidden className={cn("mx-2 h-px min-w-2 flex-1 sm:mx-3", i < at ? "bg-accent" : "bg-slate-200")} />}
          </li>
        );
      })}
    </ol>
  );
}

export function AspirationCard({
  asp,
  canManage,
  canDelete,
  viewerRole,
  isStatusPending,
  currentUserId,
  voted,
  confirmId,
  onToggleVote,
  onStatusChange,
  onAskConfirm,
  onCancelConfirm,
  onDelete,
}: AspirationCardProps) {
  const isOptimistic = asp.id.startsWith("temp-");
  const isConfirming = confirmId === asp.id;
  const cat = ASPIRATION_CATEGORIES.find((c) => c.value === asp.category);
  const authorName = asp.is_anonymous ? "Anonim" : (asp.author?.full_name ?? "Warga");
  const tone: CapTone = asp.status as CapTone;
  const href = `/dashboard/aspirations/${asp.id}`;
  // Penulis boleh mengubah selama masih baru & belum ditanggapi (author_id hanya terisi bagi penulis/staf)
  const canEditOwn = !!currentUserId && asp.author_id === currentUserId && asp.status === "baru" && !asp.admin_response && !isOptimistic;

  return (
    <article className={cn("relative overflow-hidden rounded-2xl border border-slate-200 bg-surface p-5 transition-opacity sm:p-6", isOptimistic && "pointer-events-none opacity-60")}>
      <ConfirmDialog
        open={isConfirming}
        title="Hapus aspirasi ini?"
        description="Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, hapus"
        destructive
        onConfirm={() => onDelete(asp.id)}
        onCancel={onCancelConfirm}
      />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-slate-500">
        <span>{cat?.label ?? asp.category}</span>
        {asp.rt_number && (<><span aria-hidden>·</span><span>{formatRT(asp.rt_number)}</span></>)}
        <span aria-hidden>·</span>
        <span>{formatRelativeTime(asp.created_at)}</span>
        {isOptimistic && <span>Mengirim…</span>}
        <span className="ml-auto flex items-center gap-2">
          {asp.status === "ditolak" && <CapStatus tone={tone}>Ditolak</CapStatus>}
          {canEditOwn && !canManage && <EditAspirationButton asp={asp} />}
          {canManage && !isOptimistic && (
            <>
              <label className="relative">
                <span className="sr-only">Ubah status</span>
                <select
                  value={asp.status}
                  disabled={isStatusPending}
                  onChange={(e) => onStatusChange(asp.id, e.target.value as AspirationStatus)}
                  className="h-9 cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent pl-4 pr-9 text-[14px] text-slate-800 outline-hidden hover:border-slate-900 focus:border-slate-900 disabled:opacity-50">
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
              </label>
              {canDelete && (
                <IconButton label="Hapus aspirasi" tone="danger" onClick={() => onAskConfirm(asp.id)}>
                  <Trash2 className="h-[18px] w-[18px]" />
                </IconButton>
              )}
            </>
          )}
        </span>
      </div>

      <Link href={href} className="group mt-3 block">
        <h3 className="font-serif text-[24px] font-normal leading-[1.25] text-slate-900 group-hover:underline decoration-accent decoration-2 underline-offset-4 sm:text-[28px]">{asp.title}</h3>
        <p className="mt-2 line-clamp-3 max-w-[70ch] text-[17px] leading-[1.6] text-slate-600">{asp.content}</p>
      </Link>

      {asp.image_url && (
        <Link href={href} className="mt-4 block overflow-hidden rounded-xl border border-slate-200">
          <Image src={asp.image_url} alt={`Foto aspirasi: ${asp.title}`} width={800} height={500} className="h-auto max-h-64 w-full object-cover" sizes="(max-width: 768px) 100vw, 640px" />
        </Link>
      )}

      {asp.status !== "ditolak" && (
        <div className="mt-5">
          <Journey status={asp.status} />
        </div>
      )}

      {asp.admin_response && !canManage && !isOptimistic && (
        <blockquote className="mt-5 border-l-[3px] border-accent pl-4">
          <p className="text-[14px] text-slate-500">Tanggapan pengurus</p>
          <p className="mt-1 text-[17px] leading-[1.55] text-slate-900">{asp.admin_response}</p>
          {asp.admin_response_at && (
            <p className="mt-1 text-[13px] text-slate-500">
              {formatDateLong(asp.admin_response_at)}
            </p>
          )}
        </blockquote>
      )}

      {!isOptimistic && (asp.escalated_at || canManage) && (
        <EscalateControl aspirationId={asp.id} escalatedAt={asp.escalated_at} note={asp.escalation_note} canManage={canManage} viewerRole={viewerRole} />
      )}

      {canManage && !isOptimistic && <AspirationAiPanel asp={asp} />}

      {canManage && !isOptimistic && (
        <div className="mt-5">
          <AdminResponseForm aspirationId={asp.id} status={asp.status} currentResponse={asp.admin_response} currentResponseAt={asp.admin_response_at} />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-slate-200 pt-4 text-[14px] text-slate-500">
        <span className="flex items-center gap-2">
          {asp.is_anonymous ? (
            <EyeOff className="h-4 w-4" aria-hidden />
          ) : (
            <span className="grid h-6 w-6 place-items-center rounded-full bg-pandan text-xs text-pandan-ink" aria-hidden>{authorName[0]}</span>
          )}
          {authorName}
        </span>
        <Link href={href} className="inline-flex min-h-10 items-center text-slate-700 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Detail</Link>
        {!isOptimistic && <VoteButton count={asp.upvote_count} voted={voted} onToggle={() => onToggleVote(asp.id)} />}
      </div>
    </article>
  );
}
