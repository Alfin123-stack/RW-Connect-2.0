"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, requireUser } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { flushEmailsSoon } from "../lib/email/flush";
import { isUuid } from "../lib/validators";
import { IncidentSchema } from "../lib/validations/pengurus";
import { fieldErrorsFrom } from "../lib/validations/helpers";
import type { ActionResult, IncidentReport } from "../types";

/** Laporan milik sendiri; pengurus melihat laporan di wewenangnya (RT-nya, atau semua bagi pengurus RW). */
export async function getIncidents(): Promise<IncidentReport[]> {
  const auth = await requireUser();
  if (!auth.ok) return [];

  const { data } = await auth.supabase
    .from("incident_reports")
    .select("id, kind, person_name, event_date, rt_number, note, reported_by, handled_at, created_at, reporter:users!reported_by(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);

  return (data ?? []) as unknown as IncidentReport[];
}

/** Warga melaporkan kejadian di RT-nya. RT diambil dari profil oleh database. */
export async function createIncident(input: {
  kind: string;
  person_name: string;
  event_date: string;
  note?: string;
}): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!auth.rt) return { success: false, error: "Isi RT di profilmu dulu supaya laporan sampai ke Ketua RT." };

  const parsed = IncidentSchema.safeParse(input);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { error } = await auth.supabase
    .from("incident_reports")
    .insert({ ...parsed.data, rt_number: auth.rt, reported_by: auth.userId });

  if (error) return { success: false, error: dbError(error.message, "Laporan belum terkirim. Coba lagi.") };

  revalidatePath("/dashboard/kejadian");
  flushEmailsSoon();
  return { success: true };
}

/** Pengurus menandai laporan sudah dicatat (atau membatalkan tanda itu). */
export async function setIncidentHandled(id: string, handled: boolean): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "Data tidak valid." };

  const { data, error } = await auth.supabase
    .from("incident_reports")
    .update({ handled_at: handled ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!data?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/kejadian");
  return { success: true };
}

/** Pelapor menarik laporannya selama belum dicatat; pengurus boleh menghapus. */
export async function deleteIncident(id: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "Data tidak valid." };

  const { data, error } = await auth.supabase.from("incident_reports").delete().eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!data?.length) return { success: false, error: "Laporan sudah dicatat pengurus atau tidak ditemukan." };

  revalidatePath("/dashboard/kejadian");
  return { success: true };
}
