"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, useState } from "react";
import { BrandLogo } from "../ui/BrandLogo";
import { KawungBand } from "../ui/KawungBand";
import { ThemeToggle } from "../ui/ThemeToggle";
import { GapuraArt } from "../landing/illustrations";
import { AuthScene } from "./AuthScene";
import { useDaypart } from "../../hooks/useDaypart";

interface GateCtx {
  /** 0 = tertutup … 1 = terbuka penuh */
  open: number;
  setOpen: (n: number) => void;
}
const Ctx = createContext<GateCtx>({ open: 0, setOpen: () => {} });
/** Dipakai formulir untuk menggerakkan gapura (fokus → sedikit terbuka, berhasil → terbuka penuh). */
export const useGate = () => useContext(Ctx);

/**
 * Kerangka halaman masuk/daftar: adegan kampung di latar (langit menurut jam), gapura di kiri,
 * dan formulir di atas "kertas" bergaris kawung. Bukan belah dua 50/50.
 */
export function AuthShell({
  children,
  aside,
  showGate = true,
}: {
  children: React.ReactNode;
  /** Konten kiri (mis. Kartu Warga pada register) */
  aside?: React.ReactNode;
  showGate?: boolean;
}) {
  const daypart = useDaypart();
  const [open, setOpen] = useState(0.12);
  const value = useMemo(() => ({ open, setOpen }), [open]);

  return (
    <Ctx.Provider value={value}>
      <div
        className="scene relative min-h-screen overflow-x-hidden"
        data-daypart={daypart}
        style={{ ["--open" as string]: open } as React.CSSProperties}>
        <AuthScene className="absolute inset-0 h-full w-full" />

        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 lg:px-[6vw]">
          <Link href="/" aria-label="RWConnect — beranda">
            <BrandLogo />
          </Link>
          <ThemeToggle />
        </header>

        {showGate && (
          <div className="gapura pointer-events-none absolute left-1/2 top-[68px] z-[1] w-[240px] -translate-x-1/2 text-slate-900 lg:bottom-[14%] lg:left-[8%] lg:top-auto lg:w-[min(36vw,540px)] lg:translate-x-0">
            <GapuraArt className="h-auto w-full" />
          </div>
        )}

        <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1600px] flex-col justify-center gap-8 px-5 pb-10 pt-[300px] lg:flex-row lg:items-center lg:gap-10 lg:px-[6vw] lg:pb-10 lg:pt-24">
          {aside && <div className="flex justify-center lg:mr-auto lg:flex-1 lg:justify-start lg:pl-[3vw]">{aside}</div>}
          <div className="paper-panel mx-auto w-full max-w-[480px] lg:mx-0 lg:ml-auto">
            <KawungBand height={12} />
            <div className="px-6 pb-8 pt-7 sm:px-9 sm:pb-10 sm:pt-8">{children}</div>
          </div>
        </main>
      </div>
    </Ctx.Provider>
  );
}
