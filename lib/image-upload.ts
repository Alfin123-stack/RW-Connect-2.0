"use client";

import { createClient } from "./supabase/client";
import type { ImageBucket } from "./validations/image";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_DIMENSION = 1600;

/**
 * Perkecil gambar (sisi terpanjang ≤ 1600px) dan encode ulang sebagai JPEG.
 * Encode ulang lewat canvas otomatis MENGHAPUS metadata EXIF (termasuk koordinat GPS),
 * penting untuk privasi pelapor.
 */
async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
  // latar putih agar PNG transparan tidak menjadi hitam di JPEG
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("Gagal memproses gambar.");
  return blob;
}

/** Validasi → kompres → unggah. Mengembalikan URL publik. Nama file = UUID acak (tanpa user id). */
export async function uploadImage(file: File, bucket: ImageBucket): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number])) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Ukuran gambar terlalu besar (maksimal 20 MB sebelum dikompres).");
  }
  const blob = await compressImage(file);
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("Gambar masih terlalu besar setelah dikompres.");

  const supabase = createClient();
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message.includes("row-level security") ? "Kamu tidak punya izin mengunggah gambar." : error.message);

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
