import type { SupabaseClient } from "@supabase/supabase-js";
import { isAiConfigured } from "./config";

/** AI tersedia = kunci API terisi DAN sakelar admin menyala (butuh migration 010). */
export async function getAiAvailability(supabase: SupabaseClient): Promise<boolean> {
  if (!isAiConfigured()) return false;
  const { data, error } = await supabase.rpc("ai_is_enabled");
  return !error && data === true;
}
