import { NextResponse } from "next/server";
import { processOutbox, purgeOldOutbox } from "../../../../lib/email/process-outbox";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Penyapu antrean email (coba ulang yang gagal / kirim yang tertinggal).
 * Dilindungi `Authorization: Bearer $CRON_SECRET` — Vercel Cron mengirim header ini otomatis
 * bila env CRON_SECRET diisi. Penjadwal lain (Supabase pg_cron, GitHub Actions, cron-job.org)
 * cukup memanggil GET dengan header yang sama.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await processOutbox({ budgetMs: 45_000 });
    await purgeOldOutbox().catch(() => {});
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/send-emails]", err);
    return NextResponse.json({ ok: false, error: "Gagal memproses antrean" }, { status: 500 });
  }
}
