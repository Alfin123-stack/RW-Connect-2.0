import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { AskAssistant } from "../../../components/ai/AskAssistant";
import { getAiAvailability } from "../../../lib/ai/status";
import { createServerSupabaseClient } from "../../../lib/supabase/server";

import { PageHeader } from "../../../components/ui/PageHeader";
export const metadata: Metadata = {
  title: "Tanya Asisten",
};

export const maxDuration = 60;

export default async function TanyaPage() {
  const supabase = await createServerSupabaseClient();
  const available = await getAiAvailability(supabase);

  return (
    <div className="mx-auto w-full max-w-2xl animate-fade-in space-y-5 sm:space-y-6">
      <PageHeader title="Tanya Asisten" description="Tanyakan jadwal kegiatan atau isi pengumuman RW. Jawaban diambil dari data RWConnect." />

      {available ? (
        <AskAssistant />
      ) : (
        <div className="card flex items-start gap-3 p-5 text-sm text-slate-600">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <p>
            Asisten belum aktif. Pengurus RW bisa mengaktifkannya lewat pengaturan AI. Sementara itu, lihat langsung
            halaman Pengumuman dan Kalender Kegiatan.
          </p>
        </div>
      )}
    </div>
  );
}
