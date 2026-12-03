"use client";

import { Eye, Pin, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Announcement } from "../../types";
import { ANNOUNCEMENT_CATEGORIES } from "../../constants";
import { canManageRt, formatDayMonth, formatMonthShort, formatRelativeTime, formatRT, wibParts } from "../../utils";
import { useViewer } from "../../contexts/ViewerContext";
import { CreateAnnouncementButton } from "./CreateAnnouncementButton";
import { CapStatus } from "../ui/CapStatus";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { IconButton } from "../ui/IconButton";

interface CardProps {
  item: Announcement;
  confirmId: string | null;
  deletingId: string | null;
  onAskConfirm: (id: string) => void;
  onCancelConfirm: () => void;
  onDelete: (id: string) => void;
}

const BAR: Record<string, string> = {
  tinggi: "bg-red-600",
  sedang: "bg-amber-500",
  rendah: "bg-transparent",
};

/** Pengumuman sebagai lembar di papan: blok tanggal serif, satu baris metadata, penanda prioritas di tepi. */
export default function AnnouncementCard({
  item,
  confirmId,
  deletingId,
  onAskConfirm,
  onCancelConfirm,
  onDelete,
}: CardProps) {
  const viewer = useViewer();
  const canManage = canManageRt(viewer, item.target_rt);
  const isConfirming = confirmId === item.id;
  const isOptimistic = item.id.startsWith("temp-");
  const isDeleting = deletingId === item.id;
  const d = new Date(item.published_at ?? item.created_at);
  const category = ANNOUNCEMENT_CATEGORIES.find((c) => c.value === item.category)?.label ?? item.category;
  const href = `/dashboard/announcements/${item.id}`;

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-surface transition-opacity ${
        isDeleting || isOptimistic ? "pointer-events-none opacity-50" : ""
      }`}>
      <span aria-hidden className={`absolute bottom-5 left-0 top-5 w-[3px] rounded-r-full ${BAR[item.priority] ?? ""}`} />

      <ConfirmDialog
        open={isConfirming}
        title="Hapus pengumuman ini?"
        description="Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, hapus"
        destructive
        onConfirm={() => onDelete(item.id)}
        onCancel={onCancelConfirm}
      />

      <div className="flex gap-5 p-5 pl-6 sm:gap-7 sm:p-6 sm:pl-8">
        <div className="hidden w-14 shrink-0 text-center leading-none sm:block" aria-hidden>
          <span className="block font-serif text-[40px] text-slate-900">{wibParts(d).day}</span>
          <span className="mt-1 block text-[12px] uppercase tracking-[0.12em] text-slate-500">
            {formatMonthShort(d)}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-slate-500">
            {(item.priority === "tinggi" || item.category === "penting") && <CapStatus tone="penting">Penting</CapStatus>}
            <span>{category}</span>
            <span className="sm:hidden">{formatDayMonth(d)}</span>
            {item.target_rt && (<><span aria-hidden>·</span><span>{formatRT(item.target_rt)}</span></>)}
            <span aria-hidden>·</span>
            <span>{formatRelativeTime(item.created_at)}</span>
            {isOptimistic && <span className="text-slate-500">Menyimpan…</span>}
          </p>

          <Link href={href} className="group mt-2 block">
            <h3 className="font-serif text-[24px] font-normal leading-[1.25] text-slate-900 [overflow-wrap:anywhere] group-hover:underline decoration-accent decoration-2 underline-offset-4 sm:text-[28px]">
              {item.is_pinned && <Pin className="mr-2 inline h-5 w-5 -rotate-12 align-[-2px] text-accent" aria-label="Disematkan" />}
              {item.title}
            </h3>
            <p className="mt-2 line-clamp-2 max-w-[68ch] text-[17px] leading-[1.6] text-slate-600">
              {item.content.replace(/<[^>]*>/g, "")}
            </p>
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-slate-500">
            <span className="flex min-w-0 items-center gap-2">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pandan text-xs text-pandan-ink" aria-hidden>
                {(item.author?.full_name ?? "P")[0]}
              </span>
              <span className="truncate">{item.author?.full_name ?? "Pengurus RW"}</span>
            </span>
            <span className="flex items-center gap-1.5"><Eye className="h-4 w-4" aria-hidden />{item.view_count}</span>
            <Link href={href} className="ml-auto inline-flex min-h-10 items-center text-slate-700 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">Baca</Link>
          </div>

          {canManage && !isOptimistic && (
            <div className="mt-1 flex items-center gap-1 border-t border-slate-100 pt-2 sm:hidden">
              <CreateAnnouncementButton announcement={item} />
              <IconButton label="Hapus pengumuman" tone="danger" onClick={() => onAskConfirm(item.id)}>
                <Trash2 className="h-[18px] w-[18px]" />
              </IconButton>
            </div>
          )}
        </div>

        {canManage && !isOptimistic && (
          <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex sm:flex-row">
            <CreateAnnouncementButton announcement={item} />
            <IconButton label="Hapus pengumuman" tone="danger" onClick={() => onAskConfirm(item.id)}>
                <Trash2 className="h-[18px] w-[18px]" />
              </IconButton>
          </div>
        )}
      </div>
    </article>
  );
}
