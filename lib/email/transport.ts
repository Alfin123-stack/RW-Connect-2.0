import "server-only";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { getEmailConfig } from "./config";

let cached: { key: string; transporter: Transporter } | null = null;

function getTransporter(): Transporter {
  const c = getEmailConfig();
  const key = `${c.host}:${c.port}:${c.secure}:${c.user}`;
  if (cached?.key === key) return cached.transporter;
  const transporter = nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.secure,
    auth: { user: c.user, pass: c.pass },
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
  });
  cached = { key, transporter };
  return transporter;
}

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  unsubscribeUrl: string;
}

/** Satu-satunya titik pengiriman email. Ganti penyedia cukup mengubah file ini. */
export async function sendMail(mail: OutgoingMail): Promise<void> {
  const c = getEmailConfig();
  await getTransporter().sendMail({
    from: c.from,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    headers: {
      "List-Unsubscribe": `<${mail.unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}
