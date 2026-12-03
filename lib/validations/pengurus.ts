import { z } from "zod";
import { wibDayKey } from "../../utils/date";

const rtField = z
  .string()
  .regex(/^[0-9]{2,3}$/, "RT tidak valid")
  .nullish()
  .transform((v) => v ?? null);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 3600 * 1000;

/** "YYYY-MM-DD" valid dan benar-benar ada di kalender. */
const dayString = (msg: string) =>
  z.string().regex(DAY, msg).refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), msg);

// Polling

export const PollSchema = z.object({
  title: z.string().trim().min(5, "Pertanyaan minimal 5 karakter").max(150, "Pertanyaan maksimal 150 karakter"),
  description: z
    .string()
    .max(1000, "Keterangan maksimal 1000 karakter")
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  options: z
    .array(z.string().trim().min(1, "Pilihan tidak boleh kosong").max(100, "Pilihan maksimal 100 karakter"))
    .min(2, "Minimal 2 pilihan")
    .max(8, "Maksimal 8 pilihan")
    .refine((all) => new Set(all.map((o) => o.toLowerCase())).size === all.length, "Pilihan tidak boleh sama"),
  closes_at: z.iso
    .datetime({ offset: true, error: "Batas waktu tidak valid" })
    .refine((v) => Date.parse(v) > Date.now() + 60_000, "Batas waktu harus di masa depan")
    .refine((v) => Date.parse(v) < Date.now() + 90 * DAY_MS, "Batas waktu maksimal 90 hari dari sekarang"),
  rt_number: rtField,
});

// Kas

export const CashSchema = z.object({
  rt_number: rtField,
  kind: z.enum(["masuk", "keluar"], { error: "Pilih pemasukan atau pengeluaran" }),
  amount: z
    .number({ error: "Nominal harus berupa angka" })
    .int("Nominal harus bilangan bulat (rupiah)")
    .min(1, "Nominal minimal Rp 1")
    .max(1_000_000_000_000, "Nominal terlalu besar"),
  description: z.string().trim().min(3, "Keterangan minimal 3 karakter").max(200, "Keterangan maksimal 200 karakter"),
  entry_date: dayString("Tanggal tidak valid").refine((v) => v <= wibDayKey(new Date()), "Tanggal tidak boleh di masa depan"),
});

// Laporan kejadian

const INCIDENT_KINDS = ["kelahiran", "kematian", "pendatang", "pindah"] as const;

export const IncidentSchema = z.object({
  kind: z.enum(INCIDENT_KINDS, { error: "Jenis kejadian tidak valid" }),
  person_name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
  event_date: dayString("Tanggal tidak valid").refine(
    (v) => Date.parse(`${v}T00:00:00Z`) <= Date.parse(`${wibDayKey(new Date())}T00:00:00Z`) + 30 * DAY_MS,
    "Tanggal terlalu jauh di depan",
  ).refine((v) => v >= "1900-01-01", "Tanggal tidak valid"),
  note: z
    .string()
    .max(500, "Catatan maksimal 500 karakter")
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
});
