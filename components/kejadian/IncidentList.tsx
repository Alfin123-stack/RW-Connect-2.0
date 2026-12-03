"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { useToast } from "../../hooks/useToast";
import { useViewer } from "../../contexts/ViewerContext";
import { deleteIncident, setIncidentHandled } from "../../actions/incidents";
import { canManageRt, cn, formatDateLong, formatRT } from "../../utils";
import type { IncidentReport } from "../../types";
import { INCIDENT_LABEL } from "./labels";

export function IncidentList({ items, userId }: { items: IncidentReport[]; userId: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const viewer = useViewer();
  const [target, setTarget] = useState<IncidentReport | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (it: IncidentReport) =>
    startTransition(async () => {
      const res = await setIncidentHandled(it.id, !it.handled_at);
      if (!res.success) return showToast("error", "Belum berhasil", res.error ?? "Coba lagi.");
      router.refresh();
    });

  const remove = () => {
    if (!target) return;
    startTransition(async () => {
      const res = await deleteIncident(target.id);
      if (!res.success) return showToast("error", "Belum bisa dihapus", res.error ?? "Coba lagi.");
      showToast("success", "Laporan dihapus");
      setTarget(null);
      router.refresh();
    });
  };

  return (
    <>
      <ul className="space-y-3">
        {items.map((it) => {
          const staff = canManageRt(viewer, it.rt_number);
          const mine = it.reported_by === userId;
          const canDelete = staff || (mine && !it.handled_at);
          return (
            <li key={it.id} className="rounded-2xl border border-slate-200 bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2 text-[14px] text-slate-500">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-900">{INCIDENT_LABEL[it.kind]}</span>
                <span>{formatRT(it.rt_number)}</span>
                <span className={cn(it.handled_at ? "text-emerald-700" : "text-amber-700")}>{it.handled_at ? "Sudah dicatat" : "Menunggu dicatat"}</span>
              </div>
              <h2 className="mt-2 break-words text-[20px] text-slate-900">{it.person_name}</h2>
              <p className="text-[15px] text-slate-500">
                {formatDateLong(`${it.event_date}T00:00:00+07:00`)}
                {staff && it.reporter?.full_name ? ` · dilaporkan ${it.reporter.full_name}` : ""}
              </p>
              {it.note && <p className="mt-2 whitespace-pre-line break-words text-[16px] text-slate-700">{it.note}</p>}
              {(staff || canDelete) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {staff && (
                    <Button type="button" size="md" variant="soft" disabled={pending} onClick={() => toggle(it)}>
                      <Check className="h-4 w-4" aria-hidden /> {it.handled_at ? "Batalkan tanda dicatat" : "Tandai sudah dicatat"}
                    </Button>
                  )}
                  {canDelete && (
                    <Button type="button" size="md" variant="ghost" disabled={pending} onClick={() => setTarget(it)}>
                      <Trash2 className="h-4 w-4" aria-hidden /> {mine && !staff ? "Tarik laporan" : "Hapus"}
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <ConfirmDialog open={!!target} title="Hapus laporan ini?" description="Laporan akan hilang dari daftar." confirmLabel="Ya, hapus" destructive pending={pending} onConfirm={remove} onCancel={() => setTarget(null)} />
    </>
  );
}
