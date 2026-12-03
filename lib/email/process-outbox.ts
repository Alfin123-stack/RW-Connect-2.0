import "server-only";
import { createAdminClient } from "../supabase/admin";
import { getEmailConfig, isEmailConfigured } from "./config";
import { renderEmail, type EmailJob } from "./templates";
import { sendMail } from "./transport";
import { signUnsubscribeToken } from "./token";
import type { NotificationType } from "../../types";

const MAX_ATTEMPTS = 5;
const CONCURRENCY = 4;

export interface ProcessResult {
  disabled?: boolean;
  quotaReached?: boolean;
  sent: number;
  failed: number;
  retried: number;
}

interface ClaimedRow {
  out_id: string;
  out_email: string | null;
  out_name: string | null;
  out_user_id: string;
  out_type: NotificationType | null;
  out_title: string | null;
  out_message: string | null;
  out_ref: string | null;
  out_attempts: number;
}

/** Awal hari ini menurut WIB, sebagai ISO UTC. */
function startOfTodayWibIso(now = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return new Date(`${y}-${m}-${d}T00:00:00+07:00`).toISOString();
}

/** Jeda coba ulang: 5, 20, 45, 80 menit. */
export function backoffMinutes(attempts: number): number {
  return attempts * attempts * 5;
}

const STALE_DAYS = 3;

/**
 * Email yang menunggu lebih dari beberapa hari dilewati. Tanpa ini, antrean yang menumpuk
 * selama SMTP belum dipasang akan terkirim sekaligus (dan sudah basi) begitu SMTP diaktifkan.
 */
async function skipStale(admin: ReturnType<typeof createAdminClient>): Promise<void> {
  const cutoff = new Date(Date.now() - STALE_DAYS * 24 * 3600 * 1000).toISOString();
  await admin
    .from("email_outbox")
    .update({ status: "skipped", updated_at: new Date().toISOString() })
    .eq("status", "pending")
    .lt("created_at", cutoff);
}

/**
 * Kirim email dari antrean. Aman dipanggil berulang/paralel (klaim memakai
 * FOR UPDATE SKIP LOCKED). Berhenti saat antrean habis, kuota harian tercapai,
 * atau budget waktu habis.
 */
export async function processOutbox(opts: { budgetMs?: number; batchSize?: number } = {}): Promise<ProcessResult> {
  const result: ProcessResult = { sent: 0, failed: 0, retried: 0 };
  if (!isEmailConfigured()) {
    result.disabled = true;
    return result;
  }

  const cfg = getEmailConfig();
  const admin = createAdminClient();
  const started = Date.now();
  const budget = opts.budgetMs ?? 40_000;
  const batchSize = opts.batchSize ?? 25;

  await skipStale(admin);

  while (Date.now() - started < budget) {
    const { count: sentToday } = await admin
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "sent")
      .gte("sent_at", startOfTodayWibIso());

    const remaining = cfg.dailyLimit - (sentToday ?? 0);
    if (remaining <= 0) {
      result.quotaReached = true;
      break;
    }

    const { data, error } = await admin.rpc("claim_email_batch", {
      batch_size: Math.min(batchSize, remaining),
    });
    if (error) throw new Error(`claim_email_batch: ${error.message}`);
    const rows = (data ?? []) as ClaimedRow[];
    if (rows.length === 0) break;

    for (let i = 0; i < rows.length; i += CONCURRENCY) {
      await Promise.all(
        rows.slice(i, i + CONCURRENCY).map((row) => deliver(admin, row, cfg, result)),
      );
    }
  }
  return result;
}

async function deliver(
  admin: ReturnType<typeof createAdminClient>,
  row: ClaimedRow,
  cfg: ReturnType<typeof getEmailConfig>,
  result: ProcessResult,
) {
  // Notifikasi sudah dihapus pengguna / alamat kosong → tidak ada yang dikirim
  if (!row.out_email || !row.out_title) {
    await admin
      .from("email_outbox")
      .update({ status: "skipped", updated_at: new Date().toISOString() })
      .eq("id", row.out_id);
    return;
  }

  const job: EmailJob = {
    userId: row.out_user_id,
    to: row.out_email,
    name: row.out_name ?? "Warga",
    type: row.out_type,
    title: row.out_title,
    message: row.out_message ?? "",
    referenceId: row.out_ref,
  };
  const token = signUnsubscribeToken(job.userId, cfg.tokenSecret);
  const unsubscribeUrl = `${cfg.appUrl}/unsubscribe?token=${encodeURIComponent(token)}`;
  const oneClickUrl = `${cfg.appUrl}/api/unsubscribe?token=${encodeURIComponent(token)}`;

  try {
    const mail = renderEmail(job, { appUrl: cfg.appUrl, appName: cfg.appName, unsubscribeUrl });
    await sendMail({ ...mail, to: job.to, unsubscribeUrl: oneClickUrl });
    await admin
      .from("email_outbox")
      .update({ status: "sent", sent_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() })
      .eq("id", row.out_id);
    result.sent++;
  } catch (err) {
    const message = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    const giveUp = row.out_attempts >= MAX_ATTEMPTS;
    await admin
      .from("email_outbox")
      .update({
        status: giveUp ? "failed" : "pending",
        last_error: message,
        send_after: new Date(Date.now() + backoffMinutes(row.out_attempts) * 60_000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.out_id);
    if (giveUp) result.failed++;
    else result.retried++;
  }
}

/** Hapus antrean lama (terkirim/dilewati > 30 hari) supaya tabel tidak membengkak. */
export async function purgeOldOutbox(): Promise<void> {
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  await admin.from("email_outbox").delete().in("status", ["sent", "skipped"]).lt("created_at", cutoff);
}
