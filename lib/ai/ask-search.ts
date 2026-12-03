import "server-only";

/** Pencarian sederhana dan format tanggal untuk fitur "Tanya": tanpa AI, murni kecocokan kata. */

const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "apa", "kapan", "dimana", "siapa", "bagaimana", "ada", "itu",
  "ini", "saya", "kami", "kita", "akan", "atau", "dengan", "pada", "adalah", "nya", "ya", "apakah", "tidak",
  "mau", "bisa", "sudah", "belum", "tolong", "info", "informasi", "soal", "tentang",
]);

export function tokenize(q: string): string[] {
  return [...new Set(q.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t.length > 2 && !STOPWORDS.has(t)))];
}

export function score(tokens: string[], title: string, body: string): number {
  const t = title.toLowerCase();
  const b = body.toLowerCase();
  return tokens.reduce((s, tok) => s + (t.includes(tok) ? 3 : 0) + (b.includes(tok) ? 1 : 0), 0);
}

export const fmtDate = (iso: string, withTime: boolean) =>
  new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });

export function wibMonth(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "Sabtu, 5 Desember 2026" (WIB). */
const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** "14.00" (WIB). */
const fmtClock = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");

const wibDay = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 10);

export interface DetailRow {
  label: string;
  value: string;
}

/** Rincian kegiatan dari data asli (bukan hasil tulisan AI), supaya tanggal/jam/lokasi selalu akurat. */
export function eventDetails(e: {
  start_date: string;
  end_date: string | null;
  is_all_day: boolean;
  location: string | null;
  target_rt: string | null;
}): DetailRow[] {
  const multiDay = !!e.end_date && wibDay(e.end_date) !== wibDay(e.start_date);
  const rows: DetailRow[] = [
    { label: "Tanggal", value: multiDay ? `${fmtDay(e.start_date)} – ${fmtDay(e.end_date!)}` : fmtDay(e.start_date) },
  ];
  if (e.is_all_day) rows.push({ label: "Jam", value: "Sepanjang hari" });
  else {
    const end = e.end_date && !multiDay ? `–${fmtClock(e.end_date)}` : "";
    rows.push({ label: "Jam", value: `${fmtClock(e.start_date)}${end} WIB` });
  }
  if (e.location) rows.push({ label: "Tempat", value: e.location });
  rows.push({ label: "Untuk", value: e.target_rt ? `Warga RT ${e.target_rt}` : "Semua warga" });
  return rows;
}

export function announcementDetails(a: {
  category: string;
  created_at: string;
  expires_at: string | null;
  target_rt: string | null;
}): DetailRow[] {
  const rows: DetailRow[] = [
    { label: "Terbit", value: fmtDay(a.created_at) },
    { label: "Kategori", value: a.category.charAt(0).toUpperCase() + a.category.slice(1) },
    { label: "Untuk", value: a.target_rt ? `Warga RT ${a.target_rt}` : "Semua warga" },
  ];
  if (a.expires_at) rows.push({ label: "Berlaku sampai", value: fmtDay(a.expires_at) });
  return rows;
}
