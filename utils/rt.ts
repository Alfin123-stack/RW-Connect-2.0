import type { UserRole } from "../types";

/** "03", "RT 03", "rt03" → "RT 03" (data lama dan baru sama-sama rapi). Kosong → "". */
export function formatRT(value?: string | null): string {
  const n = (value ?? "").replace(/^rt\s*/i, "").trim();
  return n ? `RT ${n}` : "";
}

/** "RT 3", "rt03", "3" → "03"; kosong → null. Sama dengan fungsi SQL norm_rt(). */
export function normalizeRT(value?: string | null): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits ? digits.padStart(2, "0") : null;
}

const ROLE_LABELS: Record<string, string> = { admin: "Admin", ketua_rw: "Ketua RW", ketua_rt: "Ketua RT", warga: "Warga" };
const JABATAN_LABELS: Record<string, string> = { ketua: "Ketua", sekretaris: "Sekretaris", bendahara: "Bendahara" };

/** "ketua_rt" → "Ketua RT"; nilai tak dikenal menjadi "Warga". */
export const roleLabel = (role?: string | null): string => ROLE_LABELS[role ?? ""] ?? "Warga";
/** "bendahara" → "Bendahara"; kosong → "". */
export const jabatanLabel = (jabatan?: string | null): string => JABATAN_LABELS[jabatan ?? ""] ?? "";

export const isRwStaff = (role?: string | null): boolean => role === "admin" || role === "ketua_rw";
export const isStaffRole = (role?: string | null): boolean => isRwStaff(role) || role === "ketua_rt";

/** Siapa dan di RT mana. Dipakai untuk menentukan isi apa yang boleh dikelola. */
export interface StaffScope {
  role?: UserRole | string | null;
  rt?: string | null;
}

/**
 * Boleh mengelola isi untuk RT tertentu? Pengurus RW untuk semua (termasuk "seluruh RW" = null);
 * Ketua RT hanya untuk RT-nya sendiri. Cermin dari fungsi SQL can_manage_rt(); yang
 * sebenarnya menegakkan aturan ini adalah database.
 */
export function canManageRt(scope: StaffScope | null | undefined, target?: string | null): boolean {
  if (!scope) return false;
  if (isRwStaff(scope.role)) return true;
  if (scope.role !== "ketua_rt") return false;
  const t = normalizeRT(target);
  return t !== null && t === normalizeRT(scope.rt);
}

/**
 * Boleh mencatat kas untuk RT tertentu? Pengurus RW untuk semua; Ketua RT dan bendahara hanya RT-nya.
 * Cermin dari fungsi SQL can_write_cash(); database yang menegakkannya.
 */
export function canWriteCash(scope: (StaffScope & { jabatan?: string | null }) | null | undefined, target?: string | null): boolean {
  if (!scope) return false;
  if (canManageRt(scope, target)) return true;
  const t = normalizeRT(target);
  return scope.jabatan === "bendahara" && t !== null && t === normalizeRT(scope.rt);
}
