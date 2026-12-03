import { describe, expect, it, vi } from "vitest";
import { EventSchema } from "../lib/validations/events";
import { CreateAnnouncementSchema } from "../lib/validations/announcements";
import { CreateAspirationSchema } from "../lib/validations/aspirations";
import { bucketPublicPrefix, storagePathFromUrl } from "../lib/validations/image";
import { fromWibInput, normalizeRT, toWibInput, wibDayStart } from "../utils";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";

const baseEvent = {
  title: "Kerja bakti",
  category: "kerja_bakti" as const,
  start_date: "2026-12-01T09:00:00+07:00",
  is_all_day: false,
};

describe("EventSchema", () => {
  it("menerima data valid dan merapikan opsional kosong", () => {
    const r = EventSchema.parse({ ...baseEvent, description: "  ", location: " Balai ", target_rt: undefined });
    expect(r.description).toBeUndefined();
    expect(r.location).toBe("Balai");
    expect(r.target_rt).toBeNull();
  });
  it("menolak selesai sebelum mulai", () => {
    const r = EventSchema.safeParse({ ...baseEvent, end_date: "2026-12-01T08:00:00+07:00" });
    expect(r.success).toBe(false);
  });
  it("menolak judul kosong, tanggal tanpa offset, dan RT aneh", () => {
    expect(EventSchema.safeParse({ ...baseEvent, title: " " }).success).toBe(false);
    expect(EventSchema.safeParse({ ...baseEvent, start_date: "2026-12-01T09:00" }).success).toBe(false);
    expect(EventSchema.safeParse({ ...baseEvent, target_rt: "RT3" }).success).toBe(false);
  });
});

describe("zona waktu WIB", () => {
  it("bolak-balik datetime-local ⇄ ISO", () => {
    const iso = fromWibInput("2026-12-01T09:00");
    expect(iso).toBe("2026-12-01T09:00:00+07:00");
    expect(new Date(iso).toISOString()).toBe("2026-12-01T02:00:00.000Z");
    expect(toWibInput("2026-12-01T02:00:00.000Z")).toBe("2026-12-01T09:00");
    expect(wibDayStart("2026-12-01")).toBe("2026-12-01T00:00:00+07:00");
  });
  it("tanggal lewat tengah malam UTC tetap benar", () => {
    expect(toWibInput("2026-12-01T20:30:00.000Z")).toBe("2026-12-02T03:30");
  });
});

describe("normalizeRT", () => {
  it("menormalkan berbagai format", () => {
    expect(normalizeRT("RT 3")).toBe("03");
    expect(normalizeRT("rt03")).toBe("03");
    expect(normalizeRT("12")).toBe("12");
    expect(normalizeRT("")).toBeNull();
    expect(normalizeRT(null)).toBeNull();
    expect(normalizeRT("abc")).toBeNull();
  });
});

describe("validasi gambar", () => {
  const ok = `${bucketPublicPrefix("aspirasi")}uuid.jpg`;
  it("hanya menerima URL dari bucket proyek", () => {
    const base = { title: "Judul", content: "Isi aspirasi cukup panjang", category: "lainnya" as const, is_anonymous: false };
    expect(CreateAspirationSchema.safeParse({ ...base, image_url: ok }).success).toBe(true);
    expect(CreateAspirationSchema.safeParse({ ...base, image_url: "https://evil.example/x.jpg" }).success).toBe(false);
    expect(CreateAspirationSchema.safeParse({ ...base, image_url: `${bucketPublicPrefix("pengumuman")}x.jpg` }).success).toBe(false);
    expect(CreateAspirationSchema.parse(base).image_url).toBeNull();
  });
  it("storagePathFromUrl mengekstrak path & menolak path traversal", () => {
    expect(storagePathFromUrl(ok, "aspirasi")).toBe("uuid.jpg");
    expect(storagePathFromUrl(ok, "pengumuman")).toBeNull();
    expect(storagePathFromUrl(`${bucketPublicPrefix("aspirasi")}../x`, "aspirasi")).toBeNull();
    expect(storagePathFromUrl(null, "aspirasi")).toBeNull();
  });
});

describe("CreateAnnouncementSchema", () => {
  const base = { title: "Judul", content: "Isi pengumuman panjang", category: "umum" as const, priority: "rendah" as const, is_pinned: false };
  it("target_rt opsional & tervalidasi", () => {
    expect(CreateAnnouncementSchema.parse(base).target_rt).toBeNull();
    expect(CreateAnnouncementSchema.parse({ ...base, target_rt: "03" }).target_rt).toBe("03");
    expect(CreateAnnouncementSchema.safeParse({ ...base, target_rt: "3x" }).success).toBe(false);
  });
});

describe("dbError", () => {
  it("menyamarkan galat database mentah dan meneruskan pesan aturan kita", async () => {
    const { dbError } = await import("../lib/db-error");
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(dbError('new row violates check constraint "x"')).toBe("Perubahan belum tersimpan. Coba lagi.");
    expect(dbError("new row violates row-level security policy")).toBe("Kamu tidak punya izin untuk ini.");
    expect(dbError("Anda tidak diizinkan mengubah role ini")).toBe("Anda tidak diizinkan mengubah role ini");
    spy.mockRestore();
  });
});
