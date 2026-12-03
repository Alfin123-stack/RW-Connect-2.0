"use server";

import { revalidatePath } from "next/cache";
import { requireRwStaff, requireSignedIn, requireStaff } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { flushEmailsSoon } from "../lib/email/flush";
import { isUuid } from "../lib/validators";
import { normalizeRT } from "../utils";
import type { Jabatan, UserRole, UserStatus } from "../types";

const ROLES: UserRole[] = ["admin", "ketua_rw", "ketua_rt", "warga"];
const JABATAN: Jabatan[] = ["ketua", "sekretaris", "bendahara"];
const STATUSES: UserStatus[] = ["pending", "active", "rejected"];

// Profile

/**
 * Fetch the full profile row for the currently authenticated user.
 * Returns null when there is no session — caller should redirect.
 */
export async function getCurrentUserProfile() {
  const auth = await requireSignedIn();
  if (!auth.ok) return null;

  const { data: profile } = await auth.supabase
    .from("users")
    .select("*")
    .eq("id", auth.userId)
    .single();

  return profile;
}

/**
 * Persist profile changes (full_name, phone, rt_number, etc.).
 * Only the authenticated user may update their own row.
 */
export async function updateUserProfile(
  updates: Partial<{
    full_name: string;
    phone: string;
    address: string;
    rt_number: string;
    avatar_url: string;
    email_notifications: boolean;
  }>,
) {
  const auth = await requireSignedIn();
  if (!auth.ok) return { success: false, error: auth.error };

  // Hanya kolom yang boleh diubah sendiri; RT disimpan dalam format 2 digit ('03').
  const safe: Record<string, unknown> = {};
  if (updates.full_name !== undefined) safe.full_name = updates.full_name.trim();
  if (updates.phone !== undefined) safe.phone = updates.phone.trim() || null;
  if (updates.address !== undefined) safe.address = updates.address.trim() || null;
  if (updates.rt_number !== undefined) safe.rt_number = normalizeRT(updates.rt_number);
  if (updates.avatar_url !== undefined) safe.avatar_url = updates.avatar_url;
  if (typeof updates.email_notifications === "boolean") safe.email_notifications = updates.email_notifications;

  const { error } = await auth.supabase
    .from("users")
    .update(safe)
    .eq("id", auth.userId);

  if (error) return { success: false, error: dbError(error.message) };

  revalidatePath("/dashboard/profile");

  return { success: true };
}

// Admin — user management

/**
 * Fetch registered users, newest first. Pengurus RW melihat semua; Ketua RT hanya warga di RT-nya
 * (dibatasi database).
 * Returns null when the caller is not authorised — caller should redirect.
 */
export async function getAllUsers() {
  const auth = await requireStaff();
  if (!auth.ok) return null;

  const { data: users, count } = await auth.supabase
    .from("users")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  return { users: users ?? [], count: count ?? 0, currentUserId: auth.userId, viewerRole: auth.role };
}

/**
 * Change the role of a target user.
 * Guards: caller must be admin/ketua_rw and cannot change their own role.
 * Ketua RT wajib punya RT di profilnya.
 */
export async function updateUserRole(
  targetUserId: string,
  newRole: UserRole,
): Promise<{ success: boolean; error?: string }> {
  const auth = await requireRwStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isUuid(targetUserId) || !ROLES.includes(newRole)) {
    return { success: false, error: "Data tidak valid." };
  }
  if (auth.userId === targetUserId) {
    return { success: false, error: "Kamu tidak bisa mengubah peran diri sendiri." };
  }

  if (newRole === "ketua_rt") {
    const { data: target } = await auth.supabase.from("users").select("rt_number").eq("id", targetUserId).single<{ rt_number: string | null }>();
    if (!normalizeRT(target?.rt_number)) {
      return { success: false, error: "Warga ini belum mengisi RT di profilnya. Ketua RT harus punya RT." };
    }
  }

  const { data: changed, error } = await auth.supabase
    .from("users")
    .update({ role: newRole })
    .eq("id", targetUserId)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/admin/users");

  return { success: true };
}

/** Atur jabatan pengurus (ketua, sekretaris, bendahara). Kosongkan untuk menghapus jabatan. */
export async function updateUserJabatan(
  targetUserId: string,
  jabatan: Jabatan | null,
): Promise<{ success: boolean; error?: string }> {
  const auth = await requireRwStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isUuid(targetUserId) || (jabatan !== null && !JABATAN.includes(jabatan))) {
    return { success: false, error: "Data tidak valid." };
  }

  const { data: changed, error } = await auth.supabase
    .from("users")
    .update({ jabatan })
    .eq("id", targetUserId)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/admin/users");
  return { success: true };
}

/**
 * Setujui / tolak pendaftaran warga (atau kembalikan ke "pending").
 * Trigger database mengirim notifikasi ke warga yang bersangkutan, lalu email lewat antrean.
 */
export async function updateUserStatus(
  targetUserId: string,
  status: UserStatus,
): Promise<{ success: boolean; error?: string }> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isUuid(targetUserId) || !STATUSES.includes(status)) {
    return { success: false, error: "Data tidak valid." };
  }
  if (auth.userId === targetUserId) {
    return { success: false, error: "Kamu tidak bisa mengubah status akun sendiri." };
  }
  if (auth.role === "ketua_rt" && status === "pending") {
    return { success: false, error: "Ketua RT hanya bisa menyetujui atau menolak pendaftar." };
  }

  // Ketua RW tidak boleh menolak atau menonaktifkan akun admin.
  if (auth.role !== "admin") {
    const { data: target } = await auth.supabase.from("users").select("role").eq("id", targetUserId).single<{ role: string }>();
    if (target?.role === "admin") {
      return { success: false, error: "Hanya admin yang bisa mengubah akun admin." };
    }
  }

  const { data: changed, error } = await auth.supabase
    .from("users")
    .update({ status })
    .eq("id", targetUserId)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/admin/users");
  flushEmailsSoon();
  return { success: true };
}
