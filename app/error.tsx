"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { Button, ButtonLink } from "../components/ui/Button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="swap w-full max-w-[520px] text-left">
        <p className="text-[14px] uppercase tracking-[0.14em] text-accent">Terjadi kesalahan</p>
        <h1 className="mt-2 text-[36px] leading-[1.15] text-slate-900 sm:text-[44px]">Ada yang tidak beres di balai.</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-slate-600">
          Kami tidak bisa memuat halaman ini. Coba muat ulang; kalau masih begitu, kembali ke dashboard.
        </p>
        {error.digest && <p className="mt-3 text-[13px] text-slate-500">Kode: {error.digest}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button onClick={reset}>
            <RefreshCw className="h-4 w-4" aria-hidden /> Coba lagi
          </Button>
          <ButtonLink href="/dashboard" variant="ghost">
            Ke dashboard
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
