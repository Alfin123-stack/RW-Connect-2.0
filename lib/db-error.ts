/** Dipakai bila perubahan tidak mengenai baris mana pun karena di luar wewenang pengguna (mis. Ketua RT pada RT lain). */
export const NOT_YOURS = "Ini di luar wewenangmu atau datanya sudah tidak ada.";

/**
 * Mengubah galat database menjadi kalimat yang bisa dibaca warga.
 * Pesan dari aturan kita sendiri ("tidak diizinkan ...") ditampilkan apa adanya;
 * galat lain dicatat di log server dan diganti kalimat umum.
 */
export function dbError(message: string, fallback = "Perubahan belum tersimpan. Coba lagi."): string {
  if (/tidak diizinkan/i.test(message)) return message;
  if (/row-level security|permission denied/i.test(message)) return "Kamu tidak punya izin untuk ini.";
  if (message) console.error("[db]", message);
  return fallback;
}
