"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { setAiEnabled, type AiAdminSettings } from "../../actions/ai";
import { useToast } from "../../hooks/useToast";

export function AiSettingsCard({ settings }: { settings: AiAdminSettings }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [enabled, setEnabled] = useState(settings.enabled);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    startTransition(async () => {
      const res = await setAiEnabled(next);
      if (!res.success) {
        setEnabled(!next);
        showToast("error", "Pengaturan AI belum tersimpan", res.error);
        return;
      }
      showToast("success", next ? "AI dinyalakan" : "AI dimatikan", next ? "Fitur AI aktif kembali." : "Aplikasi tetap bisa dipakai seperti biasa tanpa AI.");
      router.refresh();
    });
  };

  return (
    <section className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5" aria-label="Pengaturan AI">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 font-serif text-lg text-slate-900">
          <Sparkles className="h-4 w-4 text-accent" aria-hidden /> Fitur AI
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {settings.configured
            ? `AI aktif. Dipakai ${settings.usageToday} kali hari ini, dari jatah ${settings.globalLimit} kali.`
            : "AI belum dipasang. Minta pengelola aplikasi untuk memasangnya."}
        </p>
        <p className="mt-1 text-[12px] text-slate-500">
          Hasil AI hanya saran. Nomor telepon dan email disamarkan sebelum teks diproses AI.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={toggle}
        disabled={pending || !settings.configured}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${enabled && settings.configured ? "bg-slate-900" : "bg-slate-300"}`}>
        <span className="sr-only">{enabled ? "Matikan AI" : "Nyalakan AI"}</span>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full shadow transition-all ${enabled && settings.configured ? "bg-ink-fg" : "bg-white"} ${enabled ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </section>
  );
}
