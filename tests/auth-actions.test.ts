import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Kontrak otorisasi server action: tanpa login ditolak, warga biasa ditolak untuk aksi staf,
 * akun yang belum disetujui ditolak, staf aktif lolos.
 */

type Who = { signedIn: boolean; role: "warga" | "ketua_rt" | "ketua_rw" | "admin"; status: "active" | "pending" | "rejected" };
const who: Who & { targetRole?: Who["role"] } = { signedIn: true, role: "warga", status: "active" };
const ME = "11111111-1111-4111-8111-111111111111";
const TARGET = "22222222-2222-4222-8222-222222222222";

function builder(table: string) {
  let eqValue: unknown;
  const row = () =>
    table === "users"
      ? { role: eqValue === TARGET && who.targetRole ? who.targetRole : who.role, status: who.status }
      : { id: "row-1", image_url: null, admin_response: "x" };
  const result = () => ({ data: row(), error: null });
  const b: Record<string, unknown> = {};
  b.eq = (_col: string, val: unknown) => {
    eqValue = val;
    return b;
  };
  for (const m of ["select", "in", "order", "limit", "update", "insert", "upsert", "delete", "range", "or"]) {
    b[m] = () => b;
  }
  b.single = async () => result();
  b.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: [{ id: "row-1" }], count: 1, error: null }).then(res);
  return b;
}

vi.mock("../lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({
    auth: { getUser: async () => ({ data: { user: who.signedIn ? { id: ME } : null } }) },
    from: (t: string) => builder(t),
    rpc: async () => ({ data: null, error: null }),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/server", () => ({ after: () => undefined }));
vi.mock("../lib/email/flush", () => ({ flushEmailsSoon: () => undefined }));
vi.mock("../lib/ai/triage", () => ({ scheduleTriage: async () => undefined }));
vi.mock("../lib/storage-server", () => ({ removeStoredImage: async () => undefined }));

import * as announcements from "../actions/announcements";
import * as aspirations from "../actions/aspirations";
import * as users from "../actions/users";
import { isUuid } from "../lib/validators";

const ANN = { title: "Kerja bakti", content: "Kerja bakti hari Minggu pagi di pos ronda", category: "kegiatan", priority: "sedang", is_pinned: false, image_url: null } as never;
const ASP = { title: "Lampu jalan mati", content: "Lampu jalan di gang melati mati dua minggu", category: "infrastruktur", is_anonymous: false } as never;

const staffCalls: [string, () => Promise<{ success: boolean; error?: string }>][] = [
  ["createAnnouncement", () => announcements.createAnnouncement(ANN)],
  ["deleteAnnouncement", () => announcements.deleteAnnouncement(TARGET)],
  ["toggleAnnouncementPin", () => announcements.toggleAnnouncementPin(TARGET, false)],
  ["updateAspirationStatus", () => aspirations.updateAspirationStatus(TARGET, "diproses")],
  ["respondAspiration", () => aspirations.respondAspiration(TARGET, "Sudah kami catat.")],
  ["deleteAdminResponse", () => aspirations.deleteAdminResponse(TARGET)],
  ["deleteAspiration", () => aspirations.deleteAspiration(TARGET)],
  ["updateUserRole", () => users.updateUserRole(TARGET, "warga")],
  ["updateUserStatus", () => users.updateUserStatus(TARGET, "active")],
];

const memberCalls: [string, () => Promise<{ success: boolean; error?: string }>][] = [
  ["createAspiration", () => aspirations.createAspiration(ASP)],
  ["upvoteAspiration", () => aspirations.upvoteAspiration(TARGET, 0)],
  ["unvoteAspiration", () => aspirations.unvoteAspiration(TARGET, 1)],
];

beforeEach(() => {
  who.signedIn = true;
  who.role = "warga";
  who.status = "active";
});

describe("aksi staf", () => {
  for (const [name, call] of staffCalls) {
    it(`${name}: tanpa login ditolak`, async () => {
      who.signedIn = false;
      const r = await call();
      expect(r.success).toBe(false);
      expect(r.error).toMatch(/masuk lagi/i);
    });
    it(`${name}: warga biasa ditolak`, async () => {
      const r = await call();
      expect(r.success).toBe(false);
      expect(r.error).toMatch(/tidak punya izin/i);
    });
    it(`${name}: staf yang belum aktif ditolak`, async () => {
      who.role = "ketua_rw";
      who.status = "pending";
      const r = await call();
      expect(r.success).toBe(false);
    });
    it(`${name}: ketua RW aktif lolos`, async () => {
      who.role = "ketua_rw";
      const r = await call();
      expect(r.error).toBeUndefined();
      expect(r.success).toBe(true);
    });
  }
});

describe("aksi anggota", () => {
  for (const [name, call] of memberCalls) {
    it(`${name}: tanpa login ditolak`, async () => {
      who.signedIn = false;
      const r = await call();
      expect(r.success).toBe(false);
      expect(r.error).toMatch(/masuk lagi/i);
    });
    it(`${name}: akun belum disetujui ditolak`, async () => {
      who.status = "pending";
      const r = await call();
      expect(r.success).toBe(false);
      expect(r.error).toMatch(/belum disetujui/i);
    });
    it(`${name}: warga aktif lolos`, async () => {
      const r = await call();
      expect(r.error).toBeUndefined();
      expect(r.success).toBe(true);
    });
  }
});

describe("baca data sendiri", () => {
  it("getVotedAspirationIds kosong tanpa login", async () => {
    who.signedIn = false;
    expect(await aspirations.getVotedAspirationIds()).toEqual([]);
  });
  it("getAllUsers null untuk warga biasa dan tanpa login", async () => {
    expect(await users.getAllUsers()).toBeNull();
    who.signedIn = false;
    expect(await users.getAllUsers()).toBeNull();
  });
  it("getCurrentUserProfile tetap bisa dipanggil akun yang menunggu persetujuan", async () => {
    who.status = "pending";
    const p = await users.getCurrentUserProfile();
    expect(p).not.toBeNull();
  });
  it("getCurrentUserProfile null tanpa login", async () => {
    who.signedIn = false;
    expect(await users.getCurrentUserProfile()).toBeNull();
  });
});

describe("aturan khusus", () => {
  it("ketua RW tidak bisa mengubah status akun admin, tapi admin bisa", async () => {
    who.role = "ketua_rw";
    who.targetRole = "admin";
    const denied = await users.updateUserStatus(TARGET, "rejected");
    expect(denied.success).toBe(false);
    expect(denied.error).toMatch(/hanya admin/i);
    who.role = "admin";
    expect((await users.updateUserStatus(TARGET, "rejected")).success).toBe(true);
    who.targetRole = undefined;
  });
  it("menolak ID dan peran yang tidak valid", async () => {
    who.role = "admin";
    expect((await users.updateUserRole("bukan-uuid", "warga")).success).toBe(false);
    expect((await users.updateUserRole(TARGET, "superadmin" as never)).success).toBe(false);
    expect((await users.updateUserStatus(TARGET, "x" as never)).success).toBe(false);
  });
  it("tidak ada yang bisa mengubah peran dirinya sendiri", async () => {
    who.role = "admin";
    const r = await users.updateUserRole(ME, "warga");
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/diri sendiri/i);
  });
  it("tidak ada yang bisa mengubah status akunnya sendiri", async () => {
    who.role = "admin";
    const r = await users.updateUserStatus(ME, "rejected");
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/akun sendiri/i);
  });
});

describe("isUuid", () => {
  it("menerima UUID dan menolak yang lain", () => {
    expect(isUuid(TARGET)).toBe(true);
    expect(isUuid("")).toBe(false);
    expect(isUuid("abc")).toBe(false);
    expect(isUuid("22222222-2222-4222-8222-22222222222Z")).toBe(false);
    expect(isUuid(`${TARGET}; drop table users`)).toBe(false);
    expect(isUuid(null)).toBe(false);
  });
});
