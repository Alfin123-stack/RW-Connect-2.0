"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "../lib/supabase/server";
import { CreateAnnouncementSchema } from "../lib/validations/announcements";
import { fieldErrorsFrom } from "../lib/validations/helpers";
import { requireStaff } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { isUuid } from "../lib/validators";
import { flushEmailsSoon } from "../lib/email/flush";
import { removeStoredImage } from "../lib/storage-server";
import type {
  Announcement,
  AnnouncementCategory,
  AnnouncementPriority,
  CreateAnnouncementPayload,
  ActionResult,
} from "../types";

export interface GetAnnouncementsOptions {
  category?: AnnouncementCategory;
  priority?: AnnouncementPriority;
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetAnnouncementsResult {
  items: Announcement[];
  total: number;
}

export async function getAnnouncements(
  options: GetAnnouncementsOptions = {},
): Promise<GetAnnouncementsResult> {
  const { category, priority, search, page = 1, limit = 10 } = options;
  const supabase = await createServerSupabaseClient();
  const from = (page - 1) * limit;

  let query = supabase
    .from("announcements")
    .select("*, author:profiles(full_name, avatar_url)", { count: "exact" })
    .eq("is_published", true)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + limit - 1);

  if (category) query = query.eq("category", category);
  if (priority) query = query.eq("priority", priority);
  if (search) query = query.ilike("title", `%${search}%`);

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return { items: data ?? [], total: count ?? 0 };
}

export async function getAnnouncementById(id: string) {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("announcements")
    .select("*, author:profiles(full_name, avatar_url)")
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (error || !data) return null;
  return data;
}

export async function getAnnouncementTitle(id: string): Promise<string | null> {
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("announcements")
    .select("title")
    .eq("id", id)
    .single();

  return data?.title ?? null;
}

export async function incrementViewCount(id: string): Promise<void> {
  const supabase = await createServerSupabaseClient();

  const { error: rpcError } = await supabase.rpc("increment_view_count", {
    announcement_id: id,
  });

  if (rpcError) {
    const { data } = await supabase
      .from("announcements")
      .select("view_count")
      .eq("id", id)
      .single();

    await supabase
      .from("announcements")
      .update({ view_count: (data?.view_count ?? 0) + 1 })
      .eq("id", id);
  }

  // Revalidate list agar jumlah dilihat ikut berubah saat kembali ke daftar
  revalidatePath("/dashboard/announcements");
}

export async function createAnnouncement(
  payload: CreateAnnouncementPayload,
): Promise<ActionResult<Announcement>> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase, userId } = auth;

  const parsed = CreateAnnouncementSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  // Ketua RT hanya boleh menerbitkan untuk RT-nya sendiri
  const target_rt = auth.role === "ketua_rt" ? auth.rt : parsed.data.target_rt;

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      ...parsed.data,
      target_rt,
      author_id: userId,
      is_published: true,
      view_count: 0,
    })
    .select()
    .single();

  if (error) return { success: false, error: dbError(error.message) };

  revalidatePath("/dashboard/announcements");
  revalidatePath("/dashboard");
  flushEmailsSoon();

  return { success: true, data };
}

/** Ubah pengumuman. Tidak mengirim notifikasi ulang. */
export async function updateAnnouncement(
  id: string,
  payload: CreateAnnouncementPayload,
): Promise<ActionResult<Announcement>> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "ID pengumuman tidak valid" };

  const parsed = CreateAnnouncementSchema.safeParse(payload);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  const { data: before } = await auth.supabase
    .from("announcements")
    .select("image_url")
    .eq("id", id)
    .single();

  const target_rt = auth.role === "ketua_rt" ? auth.rt : parsed.data.target_rt;

  const { data, error } = await auth.supabase
    .from("announcements")
    .update({ ...parsed.data, target_rt })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) return { success: false, error: dbError(error?.message ?? "", NOT_YOURS) };

  if (before?.image_url && before.image_url !== parsed.data.image_url) {
    await removeStoredImage(auth.supabase, "pengumuman", before.image_url);
  }

  revalidatePath("/dashboard/announcements");
  revalidatePath(`/dashboard/announcements/${id}`);
  revalidatePath("/dashboard");
  return { success: true, data };
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const { data: row } = await supabase.from("announcements").select("image_url").eq("id", id).single();

  const { data: removed, error } = await supabase.from("announcements").delete().eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!removed?.length) return { success: false, error: NOT_YOURS };

  await removeStoredImage(supabase, "pengumuman", row?.image_url);

  revalidatePath("/dashboard/announcements");

  return { success: true };
}

export async function toggleAnnouncementPin(
  id: string,
  currentPinned: boolean,
): Promise<ActionResult<Announcement>> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const { data, error } = await supabase
    .from("announcements")
    .update({ is_pinned: !currentPinned })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) return { success: false, error: dbError(error?.message ?? "", NOT_YOURS) };

  revalidatePath("/dashboard/announcements");

  return { success: true, data };
}
