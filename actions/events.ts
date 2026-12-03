"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "../lib/supabase/server";
import { requireStaff } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { isUuid } from "../lib/validators";
import { EventSchema } from "../lib/validations/events";
import { fieldErrorsFrom } from "../lib/validations/helpers";
import { flushEmailsSoon } from "../lib/email/flush";
import type { ActionResult, CalendarEvent, CreateEventPayload } from "../types";

// Read

const DAY_MS = 24 * 3600 * 1000;

/** "YYYY-MM" valid → [tahun, bulan]; selain itu bulan WIB saat ini. */
function parseMonth(month?: string): [number, number] {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month ?? "");
  if (m) return [Number(m[1]), Number(m[2])];
  const wib = new Date(Date.now() + 7 * 3600 * 1000);
  return [wib.getUTCFullYear(), wib.getUTCMonth() + 1];
}

/**
 * Kegiatan untuk satu bulan kalender (format "YYYY-MM", default bulan ini, zona WIB).
 * Rentang diperlebar 7 hari di kedua sisi supaya sel minggu-sebelum/sesudah di grid ikut terisi.
 */
export async function getMonthEvents(month?: string): Promise<CalendarEvent[]> {
  const supabase = await createServerSupabaseClient();
  const [y, m] = parseMonth(month);

  const first = new Date(`${y}-${String(m).padStart(2, "0")}-01T00:00:00+07:00`).getTime();
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  const next = new Date(`${nextY}-${String(nextM).padStart(2, "0")}-01T00:00:00+07:00`).getTime();

  const { data, error } = await supabase
    .from("events")
    .select("*, organizer:profiles(full_name)")
    .gte("start_date", new Date(first - 7 * DAY_MS).toISOString())
    .lt("start_date", new Date(next + 7 * DAY_MS).toISOString())
    .order("start_date", { ascending: true })
    .limit(300);

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CalendarEvent[];
}

/** Kegiatan terdekat (mulai dari sekarang), untuk daftar "Segera". */
export async function getUpcomingEvents(limit = 8): Promise<CalendarEvent[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, organizer:profiles(full_name)")
    .gte("start_date", new Date().toISOString())
    .order("start_date", { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CalendarEvent[];
}

// Mutations (admin / ketua_rw)

function revalidateEventPages() {
  revalidatePath("/dashboard/calendar");
  revalidatePath("/dashboard");
}

export async function createEvent(
  payload: CreateEventPayload,
): Promise<ActionResult<CalendarEvent>> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = EventSchema.safeParse(payload);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  // Ketua RT hanya boleh membuat kegiatan untuk RT-nya sendiri
  const target_rt = auth.role === "ketua_rt" ? auth.rt : parsed.data.target_rt;

  const { data, error } = await auth.supabase
    .from("events")
    .insert({ ...parsed.data, target_rt, organizer_id: auth.userId })
    .select()
    .single();

  if (error) return { success: false, error: dbError(error.message) };

  revalidateEventPages();
  flushEmailsSoon();
  return { success: true, data: data as CalendarEvent };
}

export async function updateEvent(
  id: string,
  payload: CreateEventPayload,
): Promise<ActionResult<CalendarEvent>> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isUuid(id)) return { success: false, error: "ID kegiatan tidak valid" };

  const parsed = EventSchema.safeParse(payload);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { data, error } = await auth.supabase
    .from("events")
    .update({
      ...parsed.data,
      target_rt: auth.role === "ketua_rt" ? auth.rt : parsed.data.target_rt,
      // kolom opsional yang dikosongkan harus benar-benar dikosongkan
      description: parsed.data.description ?? null,
      location: parsed.data.location ?? null,
      end_date: parsed.data.end_date ?? null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return { success: false, error: dbError(error.message, NOT_YOURS) };

  revalidateEventPages();
  flushEmailsSoon();
  return { success: true, data: data as CalendarEvent };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  if (!isUuid(id)) return { success: false, error: "ID kegiatan tidak valid" };

  const { data: removed, error } = await auth.supabase.from("events").delete().eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!removed?.length) return { success: false, error: NOT_YOURS };

  revalidateEventPages();
  flushEmailsSoon();
  return { success: true };
}
