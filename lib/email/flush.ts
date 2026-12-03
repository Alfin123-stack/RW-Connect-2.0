import "server-only";
import { after } from "next/server";
import { isEmailConfigured } from "./config";
import { processOutbox } from "./process-outbox";

/**
 * Jalankan pengiriman email SETELAH respons dikirim ke pengguna, sehingga pengurus
 * tidak menunggu SMTP. Aman dipanggil dari Server Action; bila di luar konteks
 * request atau email belum dikonfigurasi, tidak melakukan apa-apa.
 */
export function flushEmailsSoon(): void {
  if (!isEmailConfigured()) return;
  try {
    after(async () => {
      try {
        await processOutbox();
      } catch (err) {
        console.error("[email] gagal memproses antrean:", err);
      }
    });
  } catch {
    // di luar konteks request — penyapu terjadwal yang akan mengirim
  }
}
