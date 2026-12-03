"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "../lib/supabase/server";
import {
  CreateAspirationSchema,
  UpdateAspirationStatusSchema,
} from "../lib/validations/aspirations";
import { z } from "zod";
import { requireRwStaff, requireStaff, requireUser } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { isUuid } from "../lib/validators";
import { flushEmailsSoon } from "../lib/email/flush";
import { scheduleTriage } from "../lib/ai/triage";
import { removeStoredImage } from "../lib/storage-server";
import type {
  Aspiration,
  AspirationCategory,
  AspirationStatus,
  CreateAspirationPayload,
  ActionResult,
} from "../types";

// Types

export interface GetAspirationsOptions {
  category?: AspirationCategory;
  status?: AspirationStatus;
  /** RT penulis, 2 digit ('03') */
  rt?: string;
  /** Hanya yang diteruskan Ketua RT ke pengurus RW */
  escalated?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetAspirationsResult {
  items: Aspiration[];
  total: number;
}

// Validation Schemas

const RespondAspirationSchema = z.object({
  id: z.string().uuid("ID aspirasi tidak valid"),
  admin_response: z
    .string()
    .min(1, "Tanggapan tidak boleh kosong")
    .max(1000, "Tanggapan maksimal 1000 karakter"),
});

// Helper

function flattenFieldErrors(
  flat: Record<string, string[] | undefined>,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const field in flat) {
    const messages = flat[field];
    if (messages && messages.length > 0) fieldErrors[field] = messages[0];
  }
  return fieldErrors;
}

// Read

export async function getAspirations(
  options: GetAspirationsOptions = {},
): Promise<GetAspirationsResult> {
  const { category, status, rt, escalated, search, page = 1, limit = 10 } = options;
  const supabase = await createServerSupabaseClient();
  const from = (page - 1) * limit;

  let query = supabase
    .from("aspirations_public")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + limit - 1);

  if (category) query = query.eq("category", category);
  if (status) query = query.eq("status", status);
  if (rt && /^[0-9]{2,3}$/.test(rt)) query = query.eq("rt_number", rt);
  if (escalated) query = query.not("escalated_at", "is", null);
  if (search) query = query.ilike("title", `%${search}%`);

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return { items: data ?? [], total: count ?? 0 };
}

// Mutations

export async function createAspiration(
  payload: CreateAspirationPayload,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase, userId } = auth;

  const parsed = CreateAspirationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: flattenFieldErrors(
        parsed.error.flatten().fieldErrors as Record<
          string,
          string[] | undefined
        >,
      ),
    };
  }

  const { data: created, error } = await supabase
    .from("aspirations")
    .insert({
      ...parsed.data,
      author_id: userId,
      status: "baru",
      upvote_count: 0,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: dbError(error.message) };

  // Saran AI untuk pengurus (ringkasan, kategori, urgensi) berjalan di latar belakang
  // dan tidak pernah menggagalkan pengiriman aspirasi.
  if (created?.id) await scheduleTriage(supabase, created.id).catch(() => undefined);

  return { success: true };
}

export async function upvoteAspiration(
  id: string,
  currentCount: number,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase, userId } = auth;

  const { error: insertError } = await supabase
    .from("aspiration_upvotes")
    .upsert(
      { aspiration_id: id, user_id: userId },
      { onConflict: "aspiration_id,user_id" },
    );

  if (insertError) return { success: false, error: insertError.message };

  const { error: rpcError } = await supabase.rpc("increment_upvote_count", {
    aspiration_id: id,
  });

  if (rpcError) {
    const { error } = await supabase
      .from("aspirations")
      .update({ upvote_count: currentCount + 1 })
      .eq("id", id);
    if (error) return { success: false, error: dbError(error.message) };
  }

  revalidatePath("/dashboard/aspirations");
  return { success: true };
}

export async function unvoteAspiration(
  id: string,
  currentCount: number,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase, userId } = auth;

  const { error: deleteError } = await supabase
    .from("aspiration_upvotes")
    .delete()
    .eq("aspiration_id", id)
    .eq("user_id", userId);

  if (deleteError) return { success: false, error: deleteError.message };

  const { error: countError } = await supabase
    .from("aspirations")
    .update({ upvote_count: Math.max(0, currentCount - 1) })
    .eq("id", id);

  if (countError) return { success: false, error: countError.message };

  revalidatePath("/dashboard/aspirations");
  return { success: true };
}

export async function updateAspirationStatus(
  id: string,
  status: AspirationStatus,
): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const parsed = UpdateAspirationStatusSchema.safeParse({ id, status });
  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: flattenFieldErrors(
        parsed.error.flatten().fieldErrors as Record<
          string,
          string[] | undefined
        >,
      ),
    };
  }

  // Menolak aspirasi WAJIB disertai alasan (tanggapan pengurus) — juga dijaga constraint database.
  if (parsed.data.status === "ditolak") {
    const { data: current } = await supabase
      .from("aspirations")
      .select("admin_response")
      .eq("id", parsed.data.id)
      .single();
    if (!current?.admin_response?.trim()) {
      return {
        success: false,
        error: "Tulis tanggapan berisi alasan penolakan terlebih dulu, lalu ubah status menjadi Ditolak.",
      };
    }
  }

  const { data: changed, error } = await supabase
    .from("aspirations")
    .update({
      status: parsed.data.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .select("id");

  if (!error && !changed?.length) return { success: false, error: NOT_YOURS };

  if (error) {
    return {
      success: false,
      error:
        error.code === "23514"
          ? "Aspirasi yang ditolak harus memiliki tanggapan berisi alasan."
          : dbError(error.message),
    };
  }

  revalidatePath("/dashboard/aspirations");
  flushEmailsSoon();
  return { success: true };
}

// Respond to Aspiration

export async function respondAspiration(
  id: string,
  admin_response: string,
): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const parsed = RespondAspirationSchema.safeParse({ id, admin_response });
  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: flattenFieldErrors(
        parsed.error.flatten().fieldErrors as Record<
          string,
          string[] | undefined
        >,
      ),
    };
  }

  const { data: changed, error } = await supabase
    .from("aspirations")
    .update({
      admin_response: parsed.data.admin_response,
      admin_response_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: NOT_YOURS };

  await supabase
    .from("aspirations")
    .update({ status: "diproses" })
    .eq("id", parsed.data.id)
    .eq("status", "baru");

  revalidatePath("/dashboard/aspirations");
  revalidatePath(`/dashboard/aspirations/${parsed.data.id}`);
  flushEmailsSoon();
  return { success: true };
}

export async function deleteAdminResponse(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const { data: changed, error } = await supabase
    .from("aspirations")
    .update({
      admin_response: null,
      admin_response_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");

  if (!error && !changed?.length) return { success: false, error: NOT_YOURS };

  if (error) {
    return {
      success: false,
      error:
        error.code === "23514"
          ? "Tanggapan aspirasi yang ditolak tidak bisa dihapus. Ubah statusnya dulu."
          : dbError(error.message),
    };
  }

  revalidatePath("/dashboard/aspirations");
  return { success: true };
}

export async function getVotedAspirationIds(): Promise<string[]> {
  const auth = await requireUser();
  if (!auth.ok) return [];

  const { data } = await auth.supabase
    .from("aspiration_upvotes")
    .select("aspiration_id")
    .eq("user_id", auth.userId);

  return data?.map((r) => r.aspiration_id) ?? [];
}

export async function deleteAspiration(id: string): Promise<ActionResult> {
  const auth = await requireRwStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  const { supabase } = auth;

  const { data: row } = await supabase.from("aspirations").select("image_url").eq("id", id).single();

  const { error } = await supabase.from("aspirations").delete().eq("id", id);

  if (error) return { success: false, error: dbError(error.message) };

  await removeStoredImage(supabase, "aspirasi", row?.image_url);

  revalidatePath("/dashboard/aspirations");
  return { success: true };
}

/**
 * Penulis mengubah aspirasinya sendiri — hanya selama status masih "baru" dan belum
 * ditanggapi pengurus (dijaga juga oleh RLS & trigger database).
 */
export async function updateOwnAspiration(
  id: string,
  payload: CreateAspirationPayload,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "ID aspirasi tidak valid" };

  const parsed = CreateAspirationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: flattenFieldErrors(
        parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>,
      ),
    };
  }

  const { data: current } = await auth.supabase
    .from("aspirations")
    .select("author_id, status, admin_response, image_url")
    .eq("id", id)
    .single();

  if (!current || current.author_id !== auth.userId) {
    return { success: false, error: "Kamu hanya bisa mengubah aspirasimu sendiri." };
  }
  if (current.status !== "baru" || current.admin_response) {
    return { success: false, error: "Aspirasi yang sudah ditanggapi tidak bisa diubah lagi." };
  }

  const { error } = await auth.supabase
    .from("aspirations")
    .update(parsed.data)
    .eq("id", id)
    .eq("author_id", auth.userId);

  if (error) return { success: false, error: dbError(error.message) };

  if (current.image_url && current.image_url !== parsed.data.image_url) {
    await removeStoredImage(auth.supabase, "aspirasi", current.image_url);
  }

  revalidatePath("/dashboard/aspirations");
  revalidatePath(`/dashboard/aspirations/${id}`);
  return { success: true };
}

export async function getAspirationById(id: string) {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("aspirations_public")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data;
}

// Teruskan ke pengurus RW

/** Ketua RT meneruskan aspirasi di RT-nya ke pengurus RW, dengan catatan singkat. */
export async function escalateAspiration(id: string, note: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.role !== "ketua_rt") return { success: false, error: "Hanya Ketua RT yang meneruskan aspirasi ke RW." };
  if (!isUuid(id)) return { success: false, error: "ID aspirasi tidak valid." };

  const clean = note.trim();
  if (clean.length > 500) return { success: false, error: "Catatan maksimal 500 karakter." };

  const { data: changed, error } = await auth.supabase
    .from("aspirations")
    .update({ escalated_at: new Date().toISOString(), escalation_note: clean || null })
    .eq("id", id)
    .is("escalated_at", null)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: "Aspirasi ini sudah diteruskan atau di luar wewenangmu." };

  revalidatePath("/dashboard/aspirations");
  revalidatePath(`/dashboard/aspirations/${id}`);
  flushEmailsSoon();
  return { success: true };
}

/** Cabut tanda "diteruskan ke RW" (oleh pengurus RW setelah ditangani, atau Ketua RT yang menariknya). */
export async function clearAspirationEscalation(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "ID aspirasi tidak valid." };

  const { data: changed, error } = await auth.supabase
    .from("aspirations")
    .update({ escalated_at: null })
    .eq("id", id)
    .not("escalated_at", "is", null)
    .select("id");

  if (error) return { success: false, error: dbError(error.message) };
  if (!changed?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/aspirations");
  revalidatePath(`/dashboard/aspirations/${id}`);
  return { success: true };
}
