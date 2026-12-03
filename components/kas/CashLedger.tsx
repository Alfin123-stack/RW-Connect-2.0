"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { useToast } from "../../hooks/useToast";
import { useViewer } from "../../contexts/ViewerContext";
import { deleteCashEntry } from "../../actions/cash";
import { canWriteCash, cn, formatDateLong, formatRT, formatRupiah } from "../../utils";
import type { CashEntry } from "../../types";
import type { CashBalance } from "../../actions/cash";

interface Group {
  key: string;
  rt: string | null;
  entries: CashEntry[];
}

/** Buku kas per RT (dan kas RW): saldo di atas, daftar catatan di bawahnya. */
export function CashLedger({ entries, balances }: { entries: CashEntry[]; balances: CashBalance[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const viewer = useViewer();
  const [target, setTarget] = useState<CashEntry | null>(null);
  const [pending, startTransition] = useTransition();

  const groups = new Map<string, Group>();
  for (const e of entries) {
    const key = e.rt_number ?? "rw";
    if (!groups.has(key)) groups.set(key, { key, rt: e.rt_number ?? null, entries: [] });
    groups.get(key)!.entries.push(e);
  }
  for (const b of balances) {
    const key = b.rt_number ?? "rw";
    if (!groups.has(key)) groups.set(key, { key, rt: b.rt_number ?? null, entries: [] });
  }
  const totals = new Map(balances.map((b) => [b.rt_number ?? "rw", b]));
  // Kas RW dulu, lalu RT berurutan
  const list = [...groups.values()].sort((a, b) => (a.rt ?? "").localeCompare(b.rt ?? ""));

  const remove = () => {
    if (!target) return;
    startTransition(async () => {
      const res = await deleteCashEntry(target.id);
      if (!res.success) return showToast("error", "Belum bisa dihapus", res.error ?? "Coba lagi.");
      showToast("success", "Catatan dihapus");
      setTarget(null);
      router.refresh();
    });
  };

  return (
    <>
      <div className="space-y-6">
        {list.map((g) => {
          const t = totals.get(g.key);
          const masuk = t?.masuk ?? 0;
          const keluar = t?.keluar ?? 0;
          const saldo = masuk - keluar;
          return (
            <section key={g.key} aria-label={g.rt ? `Kas ${formatRT(g.rt)}` : "Kas RW"} className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
              <header className="border-b border-slate-200 px-5 py-4 sm:px-6">
                <h2 className="text-[22px] text-slate-900">{g.rt ? `Kas ${formatRT(g.rt)}` : "Kas RW"}</h2>
                <p className={cn("mt-1 font-serif text-[32px] leading-none", saldo < 0 ? "text-red-700" : "text-slate-900")}>{formatRupiah(saldo)}</p>
                <p className="mt-2 text-[14px] text-slate-500">Masuk {formatRupiah(masuk)} · Keluar {formatRupiah(keluar)}</p>
              </header>
              <ul className="divide-y divide-slate-200">
                {g.entries.map((e) => (
                  <li key={e.id} className="flex items-center gap-4 px-5 py-3.5 sm:px-6">
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[16px] text-slate-900">{e.description}</span>
                      <span className="block text-[14px] text-slate-500">{formatDateLong(`${e.entry_date}T00:00:00+07:00`)}</span>
                    </span>
                    <span className={cn("shrink-0 text-[16px] tabular-nums", e.kind === "masuk" ? "text-emerald-700" : "text-red-700")}>
                      {e.kind === "masuk" ? "+" : "−"} {formatRupiah(e.amount)}
                    </span>
                    {canWriteCash(viewer, e.rt_number) && (
                      <button type="button" aria-label={`Hapus catatan ${e.description}`} onClick={() => setTarget(e)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:text-red-700">
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <ConfirmDialog open={!!target} title="Hapus catatan kas ini?" description="Saldo akan dihitung ulang. Tindakan ini tidak bisa dibatalkan." confirmLabel="Ya, hapus" destructive pending={pending} onConfirm={remove} onCancel={() => setTarget(null)} />
    </>
  );
}
