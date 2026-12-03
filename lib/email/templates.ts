import type { NotificationType } from "../../types";

export interface EmailJob {
  userId: string;
  to: string;
  name: string;
  type: NotificationType | null;
  title: string;
  message: string;
  referenceId: string | null;
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

/** Escape HTML — judul/isi berasal dari input pengguna, WAJIB di-escape. */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Hilangkan CR/LF supaya subjek tidak bisa menyisipkan header email. */
export function cleanHeader(input: string): string {
  return input.replace(/[\r\n]+/g, " ").trim().slice(0, 200);
}

const TYPE_LABEL: Record<NotificationType, string> = {
  announcement: "Pengumuman",
  event: "Kegiatan",
  aspiration_update: "Aspirasi",
  account: "Akun",
  incident: "Kejadian",
};

const CTA_LABEL: Record<NotificationType, string> = {
  announcement: "Baca pengumuman",
  event: "Lihat kalender",
  aspiration_update: "Lihat aspirasi",
  account: "Buka RWConnect",
  incident: "Lihat laporan",
};

/** Tautan tujuan di aplikasi untuk tiap jenis notifikasi. */
export function linkFor(job: Pick<EmailJob, "type" | "referenceId">, appUrl: string): string {
  const base = appUrl.replace(/\/+$/, "");
  switch (job.type) {
    case "announcement":
      return job.referenceId ? `${base}/dashboard/announcements/${job.referenceId}` : `${base}/dashboard/announcements`;
    case "event":
      return `${base}/dashboard/calendar`;
    case "aspiration_update":
      return job.referenceId ? `${base}/dashboard/aspirations/${job.referenceId}` : `${base}/dashboard/aspirations`;
    case "incident":
      return `${base}/dashboard/kejadian`;
    case "account":
      // referenceId terisi = pemberitahuan pendaftar baru untuk pengurus
      return job.referenceId ? `${base}/dashboard/admin/users` : `${base}/dashboard`;
    default:
      return `${base}/dashboard`;
  }
}

export function renderEmail(
  job: EmailJob,
  opts: { appUrl: string; appName: string; unsubscribeUrl: string },
): RenderedEmail {
  const type: NotificationType = job.type ?? "announcement";
  const first = (job.name || "Warga").trim().split(/\s+/)[0];
  const link = linkFor(job, opts.appUrl);
  const subject = cleanHeader(`[${opts.appName}] ${job.title}`);

  const text = [
    `Halo ${first},`,
    "",
    job.title,
    job.message ? `\n${job.message}` : "",
    "",
    `${CTA_LABEL[type]}: ${link}`,
    "",
    "--",
    `Kamu menerima email ini karena mengaktifkan notifikasi email di ${opts.appName}.`,
    `Berhenti berlangganan: ${opts.unsubscribeUrl}`,
  ]
    .filter((l) => l !== undefined)
    .join("\n");

  const e = escapeHtml;
  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(subject)}</title></head>
<body style="margin:0;padding:0;background:#fbf8f2;font-family:Arial,Helvetica,sans-serif;color:#1f2b28;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f2;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf9;border:1px solid #e7e0d2;border-radius:16px;overflow:hidden;">
    <tr><td style="height:6px;background:#b4482a;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td style="padding:28px 28px 8px 28px;">
      <p style="margin:0;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#b4482a;">${e(TYPE_LABEL[type])}</p>
      <h1 style="margin:10px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:24px;line-height:1.3;color:#1f2b28;">${e(job.title)}</h1>
    </td></tr>
    <tr><td style="padding:8px 28px 4px 28px;">
      <p style="margin:0 0 12px 0;font-size:16px;line-height:1.6;color:#5b6761;">Halo ${e(first)},</p>
      ${job.message ? `<p style="margin:0;font-size:16px;line-height:1.6;color:#1f2b28;white-space:pre-wrap;">${e(job.message)}</p>` : ""}
    </td></tr>
    <tr><td style="padding:20px 28px 28px 28px;">
      <a href="${e(link)}" style="display:inline-block;background:#1f2b28;color:#fbf8f2;text-decoration:none;font-size:16px;padding:12px 22px;border-radius:999px;">${e(CTA_LABEL[type])}</a>
    </td></tr>
    <tr><td style="padding:16px 28px 24px 28px;border-top:1px solid #e7e0d2;">
      <p style="margin:0;font-size:12px;line-height:1.6;color:#66716b;">Kamu menerima email ini karena mengaktifkan notifikasi email di ${e(opts.appName)}.
      <a href="${e(opts.unsubscribeUrl)}" style="color:#66716b;">Berhenti berlangganan</a>.</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;

  return { subject, text, html };
}
