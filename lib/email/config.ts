import "server-only";
/** Konfigurasi email dari environment. Semua dibaca saat dipanggil (bukan saat import). */
export function getEmailConfig() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "");
  return {
    host: process.env.SMTP_HOST ?? "",
    port: parseInt(process.env.SMTP_PORT ?? "465", 10) || 465,
    secure: (process.env.SMTP_SECURE ?? "true").toLowerCase() !== "false",
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
    from: process.env.EMAIL_FROM ?? "",
    dailyLimit: Math.max(parseInt(process.env.EMAIL_DAILY_LIMIT ?? "300", 10) || 300, 1),
    appUrl,
    tokenSecret: process.env.EMAIL_TOKEN_SECRET ?? "",
    appName: process.env.NEXT_PUBLIC_APP_NAME ?? "RWConnect",
  };
}

/** True bila SEMUA yang dibutuhkan untuk mengirim email sudah diisi. */
export function isEmailConfigured(): boolean {
  const c = getEmailConfig();
  return Boolean(c.host && c.user && c.pass && c.from && c.appUrl && c.tokenSecret);
}
