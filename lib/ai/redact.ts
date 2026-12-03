/**
 * Menghapus data pribadi yang mudah dikenali SEBELUM teks dikirim ke penyedia AI.
 * Catatan: nama orang dan alamat teks bebas TIDAK bisa dihapus andal — karena itu
 * aspirasi anonim tidak pernah dikirim bersama identitas penulisnya.
 */

const PHONE = /(?<![\d])(?:\+?62|0)[\s.-]?8[\s.-]?\d(?:[\s.-]?\d){7,11}(?![\d])/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const NIK = /(?<![\d])\d{16}(?![\d])/g;

export type PiiKind = "telepon" | "email" | "nik";

export function detectPII(text: string): PiiKind[] {
  const kinds: PiiKind[] = [];
  if (new RegExp(PHONE.source).test(text)) kinds.push("telepon");
  if (new RegExp(EMAIL.source).test(text)) kinds.push("email");
  if (new RegExp(NIK.source).test(text)) kinds.push("nik");
  return kinds;
}

export function redactPII(text: string): string {
  return text
    .replace(NIK, "[NIK]")
    .replace(EMAIL, "[EMAIL]")
    .replace(PHONE, "[TELEPON]");
}

/**
 * Menyiapkan teks pengguna untuk disisipkan ke prompt: hapus data pribadi, buang
 * karakter kontrol, netralkan penanda <data>, dan batasi panjangnya.
 */
export function sanitizeForPrompt(text: string, maxLen: number, opts: { redact?: boolean } = {}): string {
  const base = opts.redact === false ? text : redactPII(text);
  const cleaned = base
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/<\/?\s*data[^>]*>/gi, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) + "…" : cleaned;
}

/** Kata kasar umum (daftar kecil, hanya sebagai jaring pengaman tanpa AI). */
const PROFANITY = [
  "anjing", "babi", "bangsat", "bajingan", "brengsek", "kampret", "tolol", "goblok",
  "bodoh sekali", "asu", "sialan", "keparat", "bego",
];

export function hasProfanity(text: string): boolean {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9\s]/g, " ")} `;
  return PROFANITY.some((w) => t.includes(` ${w} `));
}
