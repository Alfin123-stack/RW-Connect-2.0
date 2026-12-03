"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Search, Sparkles, Wand2 } from "lucide-react";
import { useToast } from "../../hooks/useToast";
import { useAction } from "../../hooks/useAction";
import { useAiEnabled } from "../../contexts/AiContext";
import {
  analyzeAspiration,
  applyAiCategory,
  getSimilarAspirations,
  type SimilarAspiration,
} from "../../actions/ai";
import { ASPIRATION_CATEGORIES } from "../../constants";
import { AiNote } from "../ai/AiNote";

interface Props {
  asp: {
    id: string;
    category: string;
    ai_summary?: string | null;
    ai_category?: string | null;
    ai_urgency?: string | null;
    ai_flags?: string[] | null;
  };
}

const URGENCY: Record<string, { label: string; cls: string }> = {
  tinggi: { label: "Urgensi tinggi", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  sedang: { label: "Urgensi sedang", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  rendah: { label: "Urgensi rendah", cls: "border-slate-200 bg-slate-50 text-slate-600" },
};

const FLAG_LABEL: Record<string, string> = {
  kasar: "Bahasa kasar",
  data_pribadi: "Memuat data pribadi",
  tuduhan_individu: "Menuduh individu",
  bukan_aspirasi: "Mungkin bukan aspirasi",
  darurat: "Mungkin darurat",
};

const catLabel = (v?: string | null) => ASPIRATION_CATEGORIES.find((c) => c.value === v)?.label ?? v ?? "";

/** Panel saran AI untuk pengurus: ringkasan, kategori, urgensi, tanda peringatan, duplikat. */
export function AspirationAiPanel({ asp }: Props) {
  const aiEnabled = useAiEnabled();
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();
  const analyzing = useAction(analyzeAspiration, { errorTitle: "Analisis belum berhasil" });
  const finding = useAction(getSimilarAspirations, { errorTitle: "Aspirasi mirip belum bisa dicari" });
  const applying = useAction(applyAiCategory, { errorTitle: "Kategori belum berubah" });
  const busy = analyzing.pending ? "analyze" : finding.pending ? "similar" : applying.pending ? "apply" : null;
  const [local, setLocal] = useState<Props["asp"] | null>(null);
  const [similar, setSimilar] = useState<SimilarAspiration[] | null>(null);

  const view = { ...asp, ...(local ?? {}) };
  const hasData = !!(view.ai_summary || view.ai_category || view.ai_urgency);

  if (!aiEnabled && !hasData) return null;

  const analyze = async () => {
    const res = await analyzing.run(asp.id);
    if (!res.success) return;
    setLocal({
      ...asp,
      ai_summary: res.data.summary,
      ai_category: res.data.category,
      ai_urgency: res.data.urgency,
      ai_flags: res.data.flags,
    });
    startTransition(() => router.refresh());
  };

  const findSimilar = async () => {
    const res = await finding.run(asp.id);
    if (!res.success) return;
    setSimilar(res.data);
  };

  const applyCategory = async () => {
    const res = await applying.run(asp.id);
    if (!res.success) return;
    setLocal({ ...view, category: res.data.category });
    showToast("success", "Kategori diubah", `Kategori kini ${catLabel(res.data.category)}.`);
    startTransition(() => router.refresh());
  };

  const urgency = view.ai_urgency ? URGENCY[view.ai_urgency] : null;
  const showApply = view.ai_category && view.ai_category !== view.category;
  const btn =
    "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-300 px-3 text-[13px] text-slate-700 hover:bg-slate-100 disabled:opacity-50";

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-[14px]" aria-label="Saran AI">
      <AiNote />

      {view.ai_summary && <p className="mt-2 leading-relaxed text-slate-800">{view.ai_summary}</p>}

      {(urgency || (view.ai_flags && view.ai_flags.length > 0) || showApply) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {urgency && <span className={`rounded-full border px-2.5 py-0.5 text-[12px] ${urgency.cls}`}>{urgency.label}</span>}
          {view.ai_flags?.map((f) => (
            <span key={f} className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[12px] text-amber-800">
              {FLAG_LABEL[f] ?? f}
            </span>
          ))}
          {showApply && (
            <button type="button" onClick={applyCategory} disabled={busy !== null} className={btn}>
              {busy === "apply" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              Pakai kategori “{catLabel(view.ai_category)}”
            </button>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {aiEnabled && (
          <button type="button" onClick={analyze} disabled={busy !== null || pending} className={btn}>
            {busy === "analyze" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : hasData ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            {hasData ? "Analisis ulang" : "Analisis dengan AI"}
          </button>
        )}
        <button type="button" onClick={findSimilar} disabled={busy !== null} className={btn}>
          {busy === "similar" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          Cek aspirasi mirip
        </button>
      </div>

      {similar && (
        <div className="mt-3 border-t border-slate-200 pt-3">
          {similar.length === 0 ? (
            <p className="text-slate-500">Tidak ada aspirasi lain yang mirip.</p>
          ) : (
            <ul className="space-y-1.5">
              {similar.map((s) => (
                <li key={s.id} className="flex flex-wrap items-baseline gap-x-2">
                  <Link href={`/dashboard/aspirations/${s.id}`} className="text-slate-800 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">
                    {s.title}
                  </Link>
                  <span className="text-[12px] text-slate-500">
                    {s.status} · mirip {Math.round(s.similarity * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
