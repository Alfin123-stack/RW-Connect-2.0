import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

type DateInput = string | number | Date;

export function formatRelativeTime(date: DateInput): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: id });
}

// Semua tanggal dan jam ditampilkan dalam WIB, di server (UTC) maupun di browser,
// supaya hasil render server dan browser sama dan jam kegiatan tidak bergeser.
const LOCALE = "id-ID";
const TIME_ZONE = "Asia/Jakarta";
const dateFmt = (options: Intl.DateTimeFormatOptions) => (date: DateInput) =>
  new Date(date).toLocaleDateString(LOCALE, { ...options, timeZone: TIME_ZONE });

/** "01 Desember 2026" */
export const formatDate = dateFmt({ day: "2-digit", month: "long", year: "numeric" });

/** "Sabtu, 28 November 2026" */
export const formatDateFull = dateFmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** "28 November 2026" */
export const formatDateLong = dateFmt({ day: "numeric", month: "long", year: "numeric" });
/** "28 Nov 2026, 19.06" */
export const formatDateTimeShort = dateFmt({
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
/** "28 Nov" */
export const formatDayMonth = dateFmt({ day: "numeric", month: "short" });
/** "Nov" */
export const formatMonthShort = dateFmt({ month: "short" });
/** "Sab" */
export const formatWeekdayShort = dateFmt({ weekday: "short" });
/** "19.06" */
export const formatClock = (date: DateInput) =>
  new Date(date).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
/** "Sabtu" */
export const formatWeekdayLong = dateFmt({ weekday: "long" });
/** "01 Desember 2026, 18:21" */
export const formatDateTime = (date: DateInput) => `${formatDate(date)}, ${formatClock(date).replace(".", ":")}`;

// Zona waktu WIB (Asia/Jakarta, UTC+7, tanpa DST)
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Bagian tanggal dan jam menurut WIB. `weekday`: 0 = Minggu. `month`: 1–12. */
export function wibParts(date: DateInput) {
  const d = new Date(new Date(date).getTime() + WIB_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

/** "YYYY-MM-DD" menurut WIB. */
export function wibDayKey(date: DateInput): string {
  return new Date(new Date(date).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM" menurut WIB. */
export const wibMonthKey = (date: DateInput): string => wibDayKey(date).slice(0, 7);

/** ISO (UTC) → "YYYY-MM-DDTHH:mm" untuk <input type="datetime-local"> dalam WIB. */
export function toWibInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + WIB_OFFSET_MS);
  return d.toISOString().slice(0, 16);
}

/** "YYYY-MM-DDTHH:mm" (dianggap WIB) → ISO dengan offset +07:00. */
export function fromWibInput(local: string): string {
  const v = local.length === 16 ? `${local}:00` : local;
  return `${v}+07:00`;
}

/** "YYYY-MM-DD" (hari penuh, WIB) → awal hari ISO +07:00. */
export function wibDayStart(date: string): string {
  return `${date}T00:00:00+07:00`;
}
