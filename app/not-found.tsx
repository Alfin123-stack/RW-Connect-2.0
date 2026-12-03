import { BackButton } from "../components/ui/BackButton";
import { GapuraArt } from "../components/landing/illustrations";
import { ButtonLink } from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="gapura relative flex min-h-screen items-center justify-center overflow-hidden bg-bg p-6 text-slate-900">
      <div className="atmosphere opacity-60" aria-hidden />
      <div className="relative z-10 grid w-full max-w-[980px] items-center gap-10 md:grid-cols-[1fr_1fr]">
        <div className="order-2 md:order-1">
          <p className="text-[14px] uppercase tracking-[0.14em] text-accent">Kode 404</p>
          <h1 className="mt-2 text-[40px] leading-[1.15] sm:text-[52px]">Gapura ini masih tertutup.</h1>
          <p className="mt-4 max-w-[44ch] text-[18px] leading-relaxed text-slate-600">
            Halaman yang kamu cari tidak ada atau sudah dipindahkan. Yuk kembali ke balai dan cari dari sana.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/dashboard">Ke dashboard</ButtonLink>
            <BackButton />
          </div>
        </div>
        <div className="order-1 md:order-2">
          <GapuraArt className="mx-auto h-auto w-full max-w-[420px]" />
        </div>
      </div>
    </div>
  );
}
