import { ArrowRight } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { GapuraIllustration } from "./GapuraIllustration";
import { Reveal, SplitHeading } from "../ui/Reveal";

/** Penutup: undangan hangat dengan ambang (pintu terbuka). */
export function CTASection() {
  return (
    <section
      className="bg-bg px-5 pb-28 pt-24 md:px-12 lg:pb-[200px] lg:pt-32 xl:px-20"
      aria-labelledby="cta-title">
      <div className="mx-auto grid max-w-stage items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 lg:order-1">
          <SplitHeading
            id="cta-title"
            text={"Daftar untuk masuk\nke papan RW"}
            className="display-chapter text-slate-900"
          />
          <Reveal as="p" delay={300} className="mt-5 max-w-[440px] text-[20px] leading-[1.35] text-slate-500">
            Daftar gratis dengan email. Pengurus RW menyetujui akun baru sebelum bisa dipakai.
          </Reveal>
          <Reveal delay={450} className="mt-6 flex flex-wrap items-center gap-4">
            <ButtonLink href="/register" variant="primary" size="lg">
              Daftar gratis
            </ButtonLink>
            <ButtonLink href="/login" variant="text" size="lg" className="arrow-nudge">
              Sudah punya akun
              <ArrowRight className="h-4 w-4 opacity-60" aria-hidden />
            </ButtonLink>
          </Reveal>
        </div>
        <div className="order-1 lg:order-2">
          <GapuraIllustration />
        </div>
      </div>
    </section>
  );
}
