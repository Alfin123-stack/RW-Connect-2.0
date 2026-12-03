import { z } from "zod";

export type ImageBucket = "aspirasi" | "pengumuman";

/** Awalan URL publik Supabase Storage untuk satu bucket. */
export function bucketPublicPrefix(bucket: ImageBucket): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${bucket}/`;
}

/** URL gambar hanya boleh berasal dari bucket proyek ini (bukan URL sembarang). */
export function imageUrlSchema(bucket: ImageBucket) {
  return z
    .string()
    .max(500, "URL gambar terlalu panjang")
    .refine((u) => u.startsWith(bucketPublicPrefix(bucket)), "Gambar tidak valid")
    .nullish()
    .transform((v) => v || null);
}

/** Path objek di dalam bucket dari URL publik; null bila bukan URL bucket tersebut. */
export function storagePathFromUrl(url: string | null | undefined, bucket: ImageBucket): string | null {
  if (!url) return null;
  const prefix = bucketPublicPrefix(bucket);
  if (!url.startsWith(prefix)) return null;
  const path = decodeURIComponent(url.slice(prefix.length).split("?")[0]);
  return path && !path.includes("..") ? path : null;
}
