import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { PrecheckResult } from "../../actions/ai";

/** Catatan dari pemeriksaan sebelum kirim. Hanya peringatan: warga tetap bisa mengirim. */
export function PrecheckPanel({ check }: { check: PrecheckResult }) {
  return (
    <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[15px] leading-relaxed text-amber-950">
      <p className="flex items-center gap-2 font-medium">
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
        Sebelum dikirim, cek dulu
      </p>
      {check.flags.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {check.flags.map((f) => (
            <li key={f.type}>{f.message}</li>
          ))}
        </ul>
      )}
      {check.suggestion && <p className="mt-2">Saran: {check.suggestion}</p>}
      {check.similar.length > 0 && (
        <div className="mt-3">
          <p className="font-medium">Sudah ada aspirasi yang mirip. Mungkin cukup didukung saja:</p>
          <ul className="mt-1 space-y-1">
            {check.similar.map((s) => (
              <li key={s.id}>
                <Link href={`/dashboard/aspirations/${s.id}`} target="_blank" className="underline underline-offset-4">
                  {s.title}
                </Link>{" "}
                <span className="text-[13px] opacity-80">({s.status})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[14px] opacity-90">
        Ubah teksnya untuk memeriksa ulang, atau tekan “Tetap kirim” jika memang sudah sesuai.
      </p>
    </div>
  );
}
