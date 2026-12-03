"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useAction } from "../../hooks/useAction";
import { summarizeReport } from "../../actions/ai";
import { AiNote } from "../ai/AiNote";
import { Button } from "../ui/Button";

/** Penjelasan naratif atas angka statistik. Angka dihitung database; AI hanya menarasikan. */
export function AiSummaryCard({ days }: { days: number }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run: summarize, pending: busy } = useAction(summarizeReport);

  const run = async () => {
    setError(null);
    const res = await summarize(days);
    if (!res.success) {
      setError(res.error);
      return;
    }
    setText(res.data.text);
  };

  return (
    <section className="card p-4 sm:p-6" aria-label="Penjelasan statistik oleh AI">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-slate-900">Jelaskan data ini</h2>
          <p className="mt-1">
            <AiNote>Ringkasan AI dari angka {days} hari terakhir. Periksa sebelum dibagikan.</AiNote>
          </p>
        </div>
        <Button type="button" size="md" onClick={run} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
          {busy ? "Menyusun" : text ? "Buat ulang" : "Buat ringkasan"}
        </Button>
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      {text && <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{text}</p>}
    </section>
  );
}
