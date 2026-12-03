import { NextResponse } from "next/server";
import { createAdminClient } from "../../../lib/supabase/admin";
import { getEmailConfig } from "../../../lib/email/config";
import { verifyUnsubscribeToken } from "../../../lib/email/token";

export const dynamic = "force-dynamic";

/** One-click unsubscribe (RFC 8058) — dipanggil klien email lewat header List-Unsubscribe-Post. */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const userId = verifyUnsubscribeToken(token, getEmailConfig().tokenSecret);
  if (!userId) return NextResponse.json({ error: "Tautan tidak valid" }, { status: 400 });

  const { error } = await createAdminClient()
    .from("users")
    .update({ email_notifications: false })
    .eq("id", userId);
  if (error) return NextResponse.json({ error: "Gagal" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** Tautan yang dibuka lewat GET diarahkan ke halaman konfirmasi (supaya pemindai email tidak berhenti-langganan otomatis). */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  return NextResponse.redirect(new URL(`/unsubscribe?token=${encodeURIComponent(token)}`, request.url));
}
