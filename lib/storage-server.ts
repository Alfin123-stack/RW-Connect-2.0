import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { storagePathFromUrl, type ImageBucket } from "./validations/image";

/** Hapus objek gambar dari Storage (best effort — kegagalan tidak menggagalkan aksi utama). */
export async function removeStoredImage(
  supabase: SupabaseClient,
  bucket: ImageBucket,
  url: string | null | undefined,
): Promise<void> {
  const path = storagePathFromUrl(url, bucket);
  if (!path) return;
  try {
    await supabase.storage.from(bucket).remove([path]);
  } catch {
    // abaikan: objek yatim tidak berbahaya
  }
}
