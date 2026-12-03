import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatDate,
  formatDateTime,
  formatWeekdayLong,
  formatDateFull,
  formatDateLong,
  formatDateTimeShort,
  formatDayMonth,
  formatMonthShort,
  formatRT,
  formatWeekdayShort,
  fromWibInput,
  normalizeRT,
  toWibInput,
  wibDayKey,
  wibDayStart,
  wibMonthKey,
  wibParts,
} from "../utils";

const D = new Date("2026-11-28T12:06:00Z");

describe("format tanggal id-ID", () => {
  it("menghasilkan nama bulan dan hari berbahasa Indonesia", () => {
    expect(formatDateFull(D)).toMatch(/^Sabtu, 28 November 2026$/);
    expect(formatDateLong(D)).toBe("28 November 2026");
    expect(formatDayMonth(D)).toMatch(/^28 Nov/);
    expect(formatMonthShort(D)).toMatch(/^Nov/);
    expect(formatWeekdayShort(D)).toMatch(/^Sab/);
  });
  it("tanggal dan jam gabungan memuat tahun dan jam", () => {
    const s = formatDateTimeShort(D);
    expect(s).toMatch(/2026/);
    expect(s).toMatch(/\d{2}[.:]\d{2}/);
  });
  it("jam memakai dua digit", () => {
    expect(formatClock(D)).toMatch(/^\d{2}[.:]\d{2}$/);
  });
  it("menerima string ISO", () => {
    expect(formatDateLong("2026-11-28T12:06:00Z")).toBe("28 November 2026");
  });
});

describe("zona WIB dan RT", () => {
  it("bolak-balik input datetime-local", () => {
    expect(toWibInput("2026-11-28T00:00:00Z")).toBe("2026-11-28T07:00");
    expect(fromWibInput("2026-11-28T07:00")).toBe("2026-11-28T07:00:00+07:00");
    expect(wibDayStart("2026-11-28")).toBe("2026-11-28T00:00:00+07:00");
    expect(toWibInput(null)).toBe("");
  });
  it("RT dirapikan", () => {
    expect(formatRT("3")).toBe("RT 3");
    expect(formatRT("rt03")).toBe("RT 03");
    expect(formatRT(null)).toBe("");
    expect(normalizeRT("RT 3")).toBe("03");
    expect(normalizeRT("")).toBeNull();
  });
});

describe("tampilan selalu WIB, apa pun zona mesin", () => {
  // 17:30 UTC = 00:30 WIB hari berikutnya
  const lewatTengahMalam = "2026-11-28T17:30:00Z";
  it("tanggal dan jam mengikuti WIB", () => {
    expect(formatDateLong(lewatTengahMalam)).toBe("29 November 2026");
    expect(formatDate(lewatTengahMalam)).toBe("29 November 2026");
    expect(formatClock(lewatTengahMalam)).toBe("00.30");
    expect(formatDateTime(lewatTengahMalam)).toBe("29 November 2026, 00:30");
    expect(formatWeekdayLong(lewatTengahMalam)).toBe("Minggu");
  });
  it("bagian tanggal dan kunci hari/bulan memakai WIB", () => {
    expect(wibParts(lewatTengahMalam)).toMatchObject({ year: 2026, month: 11, day: 29, weekday: 0, hour: 0, minute: 30 });
    expect(wibDayKey(lewatTengahMalam)).toBe("2026-11-29");
    expect(wibMonthKey("2026-11-30T20:00:00Z")).toBe("2026-12");
  });
});
