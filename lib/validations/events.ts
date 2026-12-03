import { z } from "zod";

const EVENT_CATEGORY_VALUES = [
  "rapat",
  "kerja_bakti",
  "posyandu",
  "arisan",
  "keamanan",
  "sosial",
  "lainnya",
] as const;

const optionalText = (max: number, msg: string) =>
  z
    .string()
    .max(max, msg)
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : undefined));

export const EventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Nama kegiatan wajib diisi")
      .max(150, "Nama kegiatan maksimal 150 karakter"),
    description: optionalText(2000, "Deskripsi maksimal 2000 karakter"),
    category: z.enum(EVENT_CATEGORY_VALUES, { error: "Jenis kegiatan tidak valid" }),
    location: optionalText(150, "Lokasi maksimal 150 karakter"),
    start_date: z.iso.datetime({ offset: true, error: "Tanggal mulai tidak valid" }),
    end_date: z.iso
      .datetime({ offset: true, error: "Tanggal selesai tidak valid" })
      .optional(),
    is_all_day: z.boolean(),
    target_rt: z
      .string()
      .regex(/^[0-9]{2,3}$/, "RT tujuan tidak valid")
      .nullish()
      .transform((v) => v ?? null),
  })
  .refine((d) => !d.end_date || new Date(d.end_date) >= new Date(d.start_date), {
    message: "Waktu selesai tidak boleh sebelum waktu mulai",
    path: ["end_date"],
  });

