"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { isUuid } from "../lib/validators";
import { CashSchema } from "../lib/validations/pengurus";
import { fieldErrorsFrom } from "../lib/validations/helpers";
import { isRwStaff } from "../utils/rt";
import type { ActionResult, CashEntry } from "../types";

/** Catatan kas yang boleh dilihat pengguna (kas RW dan kas RT-nya; pengurus RW melihat semua), terbaru dulu. */
export async function getCashEntries(): Promise<CashEntry[]> {
  const auth = await requireUser();
  if (!auth.ok) return [];

  const { data } = await auth.supabase
    .from("cash_entries")
    .select("id, rt_number, entry_date, kind, amount, description, created_at")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);

  return ((data ?? []) as (Omit<CashEntry, "amount"> & { amount: number | string })[]).map((r) => ({ ...r, amount: Number(r.amount) }));
}

export interface CashBalance {
  rt_number: string | null;
  masuk: number;
  keluar: number;
}

/** Total masuk dan keluar per kas, dihitung database (bukan dari daftar yang ditampilkan). */
export async function getCashBalances(): Promise<CashBalance[]> {
  const auth = await requireUser();
  if (!auth.ok) return [];
  const { data } = await auth.supabase.from("cash_balances").select("rt_number, masuk, keluar");
  return ((data ?? []) as { rt_number: string | null; masuk: number | string; keluar: number | string }[]).map((r) => ({
    rt_number: r.rt_number,
    masuk: Number(r.masuk),
    keluar: Number(r.keluar),
  }));
}

/** Pencatat kas: pengurus RW (kas RW atau RT mana pun), Ketua RT dan bendahara (hanya RT sendiri). Database menegakkannya. */
export async function createCashEntry(input: {
  rt_number?: string | null;
  kind: "masuk" | "keluar";
  amount: number;
  description: string;
  entry_date: string;
}): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = CashSchema.safeParse(input);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const rt = isRwStaff(auth.role) ? parsed.data.rt_number : auth.rt;
  if (!isRwStaff(auth.role) && !rt) {
    return { success: false, error: "Isi RT di profilmu dulu." };
  }

  const { error } = await auth.supabase
    .from("cash_entries")
    .insert({ ...parsed.data, rt_number: rt, created_by: auth.userId });

  if (error) return { success: false, error: dbError(error.message, "Catatan belum tersimpan. Coba lagi.") };

  revalidatePath("/dashboard/kas");
  return { success: true };
}

export async function deleteCashEntry(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "Data tidak valid." };

  const { data, error } = await auth.supabase.from("cash_entries").delete().eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!data?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/kas");
  return { success: true };
}
