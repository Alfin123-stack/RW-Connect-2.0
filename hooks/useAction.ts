"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./useToast";

type Outcome = { success: boolean; error?: string };

export interface ActionOptions<R extends Outcome> {
  /** Judul toast saat gagal. Kosong = tidak ada toast (galat ditampilkan sendiri oleh pemanggil). */
  errorTitle?: string;
  /** Toast saat berhasil: [judul, keterangan]. */
  successToast?: [title: string, message?: string];
  /** Muat ulang data halaman setelah berhasil. */
  refresh?: boolean;
  onSuccess?: (result: R) => void;
}

export const ACTION_FAILED = "Terjadi gangguan. Coba lagi sebentar lagi.";

type Toast = (type: "success" | "error" | "info", title: string, message?: string) => void;

/**
 * Inti tanpa React: menjalankan aksi server, menangkap error tak terduga,
 * lalu memberi tahu lewat toast. Dipisah supaya mudah diuji.
 */
export async function runAction<A extends unknown[], R extends Outcome>(
  fn: (...args: A) => Promise<R>,
  args: A,
  opts: ActionOptions<R>,
  deps: { toast: Toast; refresh: () => void },
): Promise<R> {
  let result: R;
  try {
    result = await fn(...args);
  } catch {
    result = { success: false, error: ACTION_FAILED } as R;
  }
  if (!result.success) {
    if (opts.errorTitle) deps.toast("error", opts.errorTitle, result.error ?? "Coba lagi.");
    return result;
  }
  if (opts.successToast) deps.toast("success", opts.successToast[0], opts.successToast[1]);
  if (opts.refresh) deps.refresh();
  opts.onSuccess?.(result);
  return result;
}

/**
 * Menjalankan satu aksi server dengan status "sedang berjalan", toast galat,
 * dan (opsional) toast berhasil serta muat ulang halaman.
 */
export function useAction<A extends unknown[], R extends Outcome>(fn: (...args: A) => Promise<R>, opts: ActionOptions<R> = {}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (...args: A) => {
      setPending(true);
      try {
        return await runAction(fn, args, opts, { toast: showToast, refresh: () => router.refresh() });
      } finally {
        setPending(false);
      }
    },
    // opts dibuat ulang tiap render; yang dipakai hanya nilainya saat dipanggil
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fn, router, showToast, opts.errorTitle, opts.refresh, opts.onSuccess, opts.successToast?.[0], opts.successToast?.[1]],
  );

  return { run, pending };
}
