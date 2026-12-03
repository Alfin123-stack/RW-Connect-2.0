"use server";

import { requireSignedIn } from "../lib/auth";
import type { Notification } from "../types";

/** Notifikasi terbaru milik akun yang sedang login. */
export async function getNotifications(): Promise<Notification[]> {
  const auth = await requireSignedIn();
  if (!auth.ok) return [];

  const { data } = await auth.supabase
    .from("notifications")
    .select("*")
    .eq("user_id", auth.userId)
    .order("created_at", { ascending: false })
    .limit(8);

  return (data ?? []) as Notification[];
}

/** Tandai notifikasi sebagai sudah dibaca. Hanya milik sendiri yang bisa diubah. */
export async function markNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;

  const auth = await requireSignedIn();
  if (!auth.ok) return;

  await auth.supabase
    .from("notifications")
    .update({ is_read: true })
    .in("id", ids)
    .eq("user_id", auth.userId);
}
