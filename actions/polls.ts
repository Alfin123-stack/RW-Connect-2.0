"use server";

import { revalidatePath } from "next/cache";
import { requireStaff, requireUser } from "../lib/auth";
import { dbError, NOT_YOURS } from "../lib/db-error";
import { canManageRt } from "../utils/rt";
import { isUuid } from "../lib/validators";
import { PollSchema } from "../lib/validations/pengurus";
import { fieldErrorsFrom } from "../lib/validations/helpers";
import type { ActionResult, Poll } from "../types";

type PollRow = Omit<Poll, "options" | "my_option_id">;

/** Polling yang boleh dilihat pengguna (dibatasi database), terbaru dulu, lengkap dengan hasil suara. */
export async function getPolls(): Promise<Poll[]> {
  const auth = await requireUser();
  if (!auth.ok) return [];

  const [pollsRes, optionsRes, countsRes, votesRes] = await Promise.all([
    auth.supabase.from("polls").select("id, title, description, rt_number, closes_at, is_closed, created_at").order("created_at", { ascending: false }).limit(50),
    auth.supabase.from("poll_options").select("id, poll_id, label, position").order("position"),
    auth.supabase.rpc("poll_counts"),
    auth.supabase.from("poll_votes").select("poll_id, option_id").eq("user_id", auth.userId),
  ]);

  const polls = (pollsRes.data ?? []) as PollRow[];
  const counts = new Map<string, number>(
    ((countsRes.data ?? []) as { option_id: string; votes: number | string }[]).map((c) => [c.option_id, Number(c.votes)]),
  );
  const mine = new Map<string, string>(
    ((votesRes.data ?? []) as { poll_id: string; option_id: string }[]).map((v) => [v.poll_id, v.option_id]),
  );
  const options = (optionsRes.data ?? []) as { id: string; poll_id: string; label: string; position: number }[];

  const now = Date.now();
  return polls.map((p) => {
    const my = mine.get(p.id) ?? null;
    // Hasil baru dikirim ke peramban setelah pengguna memilih atau polling selesai, supaya tidak memengaruhi pilihan
    const reveal = !!my || canManageRt(auth, p.rt_number) || p.is_closed || Date.parse(p.closes_at) <= now;
    return {
      ...p,
      options: options
        .filter((o) => o.poll_id === p.id)
        .map((o) => ({ id: o.id, label: o.label, position: o.position, votes: reveal ? (counts.get(o.id) ?? 0) : 0 })),
      my_option_id: my,
    };
  });
}

export async function createPoll(input: {
  title: string;
  description?: string;
  options: string[];
  closes_at: string;
  rt_number?: string | null;
}): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = PollSchema.safeParse(input);
  if (!parsed.success) return { success: false, fieldErrors: fieldErrorsFrom(parsed.error) };

  // Ketua RT hanya boleh membuat polling untuk RT-nya
  const rt = auth.role === "ketua_rt" ? auth.rt : parsed.data.rt_number;

  const { data: poll, error } = await auth.supabase
    .from("polls")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      rt_number: rt,
      closes_at: parsed.data.closes_at,
      created_by: auth.userId,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !poll) return { success: false, error: dbError(error?.message ?? "", "Polling belum tersimpan. Coba lagi.") };

  const { error: optError } = await auth.supabase
    .from("poll_options")
    .insert(parsed.data.options.map((label, position) => ({ poll_id: poll.id, label, position })));

  if (optError) {
    await auth.supabase.from("polls").delete().eq("id", poll.id);
    return { success: false, error: dbError(optError.message, "Polling belum tersimpan. Coba lagi.") };
  }

  revalidatePath("/dashboard/polling");
  return { success: true };
}

export async function votePoll(pollId: string, optionId: string): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(pollId) || !isUuid(optionId)) return { success: false, error: "Data tidak valid." };

  const { error } = await auth.supabase
    .from("poll_votes")
    .insert({ poll_id: pollId, option_id: optionId, user_id: auth.userId });

  if (error) {
    if (error.code === "23505") return { success: false, error: "Kamu sudah memberikan suara di polling ini." };
    if (error.code === "23503") return { success: false, error: "Pilihan tidak ditemukan." };
    if (/row-level security/i.test(error.message)) {
      return { success: false, error: "Polling ini sudah ditutup atau bukan untuk RT-mu." };
    }
    return { success: false, error: dbError(error.message, "Suaramu belum terkirim. Coba lagi.") };
  }

  revalidatePath("/dashboard/polling");
  return { success: true };
}

export async function closePoll(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "Data tidak valid." };

  const { data, error } = await auth.supabase.from("polls").update({ is_closed: true }).eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!data?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/polling");
  return { success: true };
}

export async function deletePoll(id: string): Promise<ActionResult> {
  const auth = await requireStaff();
  if (!auth.ok) return { success: false, error: auth.error };
  if (!isUuid(id)) return { success: false, error: "Data tidak valid." };

  const { data, error } = await auth.supabase.from("polls").delete().eq("id", id).select("id");
  if (error) return { success: false, error: dbError(error.message) };
  if (!data?.length) return { success: false, error: NOT_YOURS };

  revalidatePath("/dashboard/polling");
  return { success: true };
}
