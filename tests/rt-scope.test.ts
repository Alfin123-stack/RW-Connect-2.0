import { describe, expect, it } from "vitest";
import { canManageRt, canWriteCash, isRwStaff, isStaffRole, jabatanLabel, roleLabel } from "../utils/rt";
import { CashSchema, IncidentSchema, PollSchema } from "../lib/validations/pengurus";
import { formatRupiah } from "../utils/text";

describe("wewenang per RT", () => {
  const rt3 = { role: "ketua_rt", rt: "3" };
  it("pengurus RW mengelola semua, termasuk seluruh RW", () => {
    for (const role of ["admin", "ketua_rw"]) {
      expect(canManageRt({ role, rt: null }, null)).toBe(true);
      expect(canManageRt({ role, rt: null }, "07")).toBe(true);
    }
  });
  it("Ketua RT hanya RT-nya, tidak untuk seluruh RW", () => {
    expect(canManageRt(rt3, "03")).toBe(true);
    expect(canManageRt(rt3, "04")).toBe(false);
    expect(canManageRt(rt3, null)).toBe(false);
  });
  it("warga dan tamu tidak mengelola apa pun", () => {
    expect(canManageRt({ role: "warga", rt: "3" }, "03")).toBe(false);
    expect(canManageRt(null, "03")).toBe(false);
    expect(canManageRt({ role: "ketua_rt", rt: null }, null)).toBe(false);
  });
  it("bendahara boleh mencatat kas RT-nya saja", () => {
    const b = { role: "warga", rt: "02", jabatan: "bendahara" };
    expect(canWriteCash(b, "2")).toBe(true);
    expect(canWriteCash(b, "03")).toBe(false);
    expect(canWriteCash(b, null)).toBe(false);
    expect(canWriteCash({ role: "warga", rt: "02", jabatan: "sekretaris" }, "02")).toBe(false);
    expect(canWriteCash(rt3, "03")).toBe(true);
  });
  it("label dan penanda peran", () => {
    expect(isRwStaff("ketua_rt")).toBe(false);
    expect(isStaffRole("ketua_rt")).toBe(true);
    expect(roleLabel("ketua_rt")).toBe("Ketua RT");
    expect(roleLabel(undefined)).toBe("Warga");
    expect(jabatanLabel("bendahara")).toBe("Bendahara");
    expect(jabatanLabel(null)).toBe("");
  });
});

describe("validasi polling, kas, kejadian", () => {
  const soon = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
  it("polling", () => {
    expect(PollSchema.safeParse({ title: "Iuran naik?", options: ["Ya", "Tidak"], closes_at: soon }).success).toBe(true);
    expect(PollSchema.safeParse({ title: "Iuran naik?", options: ["Ya"], closes_at: soon }).success).toBe(false);
    expect(PollSchema.safeParse({ title: "Iuran naik?", options: ["Ya", "ya"], closes_at: soon }).success).toBe(false);
    expect(PollSchema.safeParse({ title: "Iuran naik?", options: ["Ya", "Tidak"], closes_at: "2020-01-01T00:00:00Z" }).success).toBe(false);
    expect(PollSchema.safeParse({ title: "Iuran naik?", options: ["Ya", "Tidak"], closes_at: soon, rt_number: "abc" }).success).toBe(false);
  });
  it("kas", () => {
    const ok = { kind: "masuk", amount: 50000, description: "Iuran", entry_date: "2026-01-05" };
    expect(CashSchema.safeParse(ok).success).toBe(true);
    expect(CashSchema.safeParse({ ...ok, amount: 0 }).success).toBe(false);
    expect(CashSchema.safeParse({ ...ok, amount: 1.5 }).success).toBe(false);
    expect(CashSchema.safeParse({ ...ok, entry_date: "2099-01-01" }).success).toBe(false);
    expect(CashSchema.safeParse({ ...ok, entry_date: "2026-02-30" }).success).toBe(false);
    expect(CashSchema.safeParse({ ...ok, kind: "hibah" }).success).toBe(false);
  });
  it("kejadian", () => {
    const ok = { kind: "kelahiran", person_name: "Budi", event_date: "2026-01-05" };
    expect(IncidentSchema.safeParse(ok).success).toBe(true);
    expect(IncidentSchema.safeParse({ ...ok, kind: "lain" }).success).toBe(false);
    expect(IncidentSchema.safeParse({ ...ok, person_name: "B" }).success).toBe(false);
    expect(IncidentSchema.safeParse({ ...ok, event_date: "2099-01-01" }).success).toBe(false);
  });
  it("format rupiah", () => {
    expect(formatRupiah(1500000)).toMatch(/Rp\s?1\.500\.000/);
  });
});
