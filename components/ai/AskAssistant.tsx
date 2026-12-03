"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Loader2, Megaphone, Send } from "lucide-react";
import { askAssistant, type AskResult } from "../../actions/ai";
import { useAction } from "../../hooks/useAction";
import { AiNote } from "./AiNote";
import { Button } from "../ui/Button";

const EXAMPLES = [
  "Kapan kerja bakti berikutnya?",
  "Pengumuman apa yang berlaku untuk RT saya?",
  "Ada kegiatan apa minggu ini?",
];

interface Turn {
  question: string;
  result?: AskResult;
  error?: string;
}

/** Baris pertama = jawaban utama; baris berawalan "- " = butir daftar; sisanya paragraf biasa. */
function AnswerText({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const isBullet = (l: string) => /^[-•*]\s+/.test(l);
  const clean = (l: string) => l.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "");
  const lead = lines.filter((l) => !isBullet(l));
  const items = lines.filter(isBullet).map(clean);
  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed text-slate-700">
      {lead.map((l, i) => (
        <p key={i} className={i === 0 ? "text-base font-semibold text-slate-900" : undefined}>
          {clean(l)}
        </p>
      ))}
      {items.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 marker:text-slate-400">
          {items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AskAssistant() {
  const [q, setQ] = useState("");
  const { run: sendQuestion, pending: busy } = useAction(askAssistant);
  const [turns, setTurns] = useState<Turn[]>([]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (text.length < 3 || busy) return;
    setQ("");
    const res = await sendQuestion(text);
    setTurns((t) => [
      { question: text, ...(res.success ? { result: res.data } : { error: res.error }) },
      ...t,
    ]);
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(q);
        }}
        className="card flex flex-col gap-3 p-4 sm:p-5">
        <label htmlFor="ask-q" className="text-sm font-semibold text-slate-700">
          Mau tanya apa?
        </label>
        <div className="flex gap-2">
          <input
            id="ask-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={300}
            placeholder="Contoh: kapan posyandu bulan ini?"
            className="input min-w-0 flex-1 text-sm"
            autoComplete="off"
          />
          <Button type="submit" size="md" className="h-11 shrink-0" disabled={busy || q.trim().length < 3}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            <span className="hidden sm:inline">{busy ? "Mencari" : "Tanya"}</span>
            <span className="sr-only sm:hidden">Tanya</span>
          </Button>
        </div>
        {turns.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => void ask(ex)}
                disabled={busy}
                className="rounded-full border border-slate-300 px-3 py-1.5 text-[13px] text-slate-700 hover:border-slate-900 disabled:opacity-50">
                {ex}
              </button>
            ))}
          </div>
        )}
        <AiNote>Dijawab AI dari pengumuman dan kegiatan RW saja. Untuk hal penting, cek sumbernya.</AiNote>
      </form>

      {turns.map((t, i) => (
        <article key={`${i}-${t.question}`} className="card space-y-3 p-4 sm:p-5">
          <p className="text-sm font-semibold text-slate-900">{t.question}</p>
          {t.error && <p role="alert" className="text-sm text-red-600">{t.error}</p>}
          {t.result && (
            <>
              <AnswerText text={t.result.answer} />
              {t.result.sources.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[12px] font-medium uppercase tracking-wide text-slate-500">Rincian dan sumber</p>
                  <ul className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    {t.result.sources.map((s) => (
                      <li key={s.code} className="rounded-xl border border-slate-200 p-3">
                        <Link
                          href={s.href}
                          className="inline-flex items-start gap-1.5 text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">
                          {s.kind === "pengumuman" ? (
                            <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                          ) : (
                            <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                          )}
                          <span className="min-w-0 break-words">{s.label}</span>
                        </Link>
                        <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-500">
                          {s.kind === "pengumuman" ? "Pengumuman" : "Kegiatan"}
                        </p>
                        {s.details.length > 0 && (
                          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]">
                            {s.details.map((d) => (
                              <div key={d.label} className="contents">
                                <dt className="text-slate-500">{d.label}</dt>
                                <dd className="min-w-0 break-words text-slate-800">{d.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </article>
      ))}
    </div>
  );
}
