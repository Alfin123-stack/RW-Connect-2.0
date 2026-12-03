"use server";

import { createAdminClient } from "../lib/supabase/admin";
import { getEmailConfig } from "../lib/email/config";
import { verifyUnsubscribeToken } from "../lib/email/token";

export async function unsubscribeAction(formData: FormData): Promise<{ success: boolean; error?: string }> {
  const token = String(formData.get("token") ?? "");
  const userId = verifyUnsubscribeToken(token, getEmailConfig().tokenSecret);
  if (!userId) return { success: false, error: "Tautan tidak valid atau sudah rusak." };

  const { error } = await createAdminClient()
    .from("users")
    .update({ email_notifications: false })
    .eq("id", userId);
  if (error) return { success: false, error: "Gagal menyimpan. Coba lagi." };
  return { success: true };
}
