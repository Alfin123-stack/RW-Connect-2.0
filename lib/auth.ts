import "server-only";
import { createServerSupabaseClient } from "./supabase/server";
import { isRwStaff, isStaffRole, normalizeRT } from "../utils/rt";
import type { UserRole } from "../types";

type ServerClient = Awaited<ReturnType<typeof createServerSupabaseClient>>;

type AuthCode = "unauthorized" | "inactive" | "forbidden";

/** Satu-satunya tempat teks kegagalan otorisasi, supaya semua action memakai kalimat yang sama. */
const AUTH_MESSAGES: Record<AuthCode, string> = {
  unauthorized: "Sesi habis. Silakan masuk lagi.",
  inactive: "Akunmu belum disetujui pengurus RW.",
  forbidden: "Kamu tidak punya izin untuk ini.",
};

export type SignedIn = { ok: true; supabase: ServerClient; userId: string };
export type AuthOk = SignedIn & { role: UserRole; /** RT milik pengguna ('03'), null bila belum diisi */ rt: string | null };
export type AuthFail = { ok: false; code: AuthCode; error: string };

function fail(code: AuthCode): AuthFail {
  return { ok: false, code, error: AUTH_MESSAGES[code] };
}

/**
 * Sudah login, status akun TIDAK diperiksa. Untuk hal yang memang boleh dilakukan
 * akun yang masih menunggu persetujuan (baca profil sendiri, notifikasi).
 */
export async function requireSignedIn(): Promise<SignedIn | AuthFail> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized");
  return { ok: true, supabase, userId: user.id };
}

/** Pengguna login dan AKTIF (bukan akun pending/ditolak). */
export async function requireUser(): Promise<AuthOk | AuthFail> {
  const session = await requireSignedIn();
  if (!session.ok) return session;
  const { supabase, userId } = session;

  const { data: profile } = await supabase
    .from("users")
    .select("role, status, rt_number")
    .eq("id", userId)
    .single<{ role: string; status: string; rt_number: string | null }>();

  if (!profile) return fail("forbidden");
  if (profile.status !== "active") return fail("inactive");
  return { ok: true, supabase, userId, role: profile.role as UserRole, rt: normalizeRT(profile.rt_number) };
}

/**
 * Pengurus aktif: admin, Ketua RW, atau Ketua RT. Ketua RT hanya berwenang atas RT-nya;
 * tiap action memeriksa itu lewat canManageRt() dan database menegakkannya.
 */
export async function requireStaff(): Promise<AuthOk | AuthFail> {
  const res = await requireUser();
  if (!res.ok) return res;
  if (!isStaffRole(res.role)) return fail("forbidden");
  if (res.role === "ketua_rt" && !res.rt) return fail("forbidden");
  return res;
}

/** Hanya admin atau Ketua RW (urusan seluruh RW). */
export async function requireRwStaff(): Promise<AuthOk | AuthFail> {
  const res = await requireUser();
  if (!res.ok) return res;
  if (!isRwStaff(res.role)) return fail("forbidden");
  return res;
}

/** Untuk halaman server: siapa yang login, apakah ia pengurus (RW atau RT), dan RT-nya. Tidak pernah melempar. */
export async function getCurrentUserRole(): Promise<{
  userId: string | null;
  /** Pengurus apa pun (admin, Ketua RW, Ketua RT) */
  isAdmin: boolean;
  role: UserRole | null;
  rt: string | null;
}> {
  const session = await requireSignedIn();
  if (!session.ok) return { userId: null, isAdmin: false, role: null, rt: null };

  const { data: profile } = await session.supabase
    .from("users")
    .select("role, rt_number")
    .eq("id", session.userId)
    .single<{ role: UserRole; rt_number: string | null }>();

  return {
    userId: session.userId,
    isAdmin: isStaffRole(profile?.role),
    role: profile?.role ?? null,
    rt: normalizeRT(profile?.rt_number),
  };
}
