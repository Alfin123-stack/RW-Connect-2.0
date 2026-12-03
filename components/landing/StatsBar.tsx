import { Reveal } from "../ui/Reveal";

const RT = Array.from({ length: 8 }, (_, i) => `RT ${String(i + 1).padStart(2, "0")}`);

/** Jalur RT yang berjalan pelan — penanda "untuk setiap RT", bukan klaim pengguna. */
export function StatsBar() {
  const loop = [...RT, ...RT, ...RT, ...RT];
  return (
    <section className="bg-bg pb-16 pt-6 sm:pb-24" aria-label="Untuk setiap RT">
      <Reveal as="p" y={12} className="mb-6 text-center text-[15px] text-slate-500">
        Untuk setiap RT di lingkunganmu
      </Reveal>
      <div className="marquee relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <ul className="marquee-track gap-0" aria-hidden>
          {loop.map((rt, i) => (
            <li
              key={`${rt}-${i}`}
              className="mx-5 flex shrink-0 items-center gap-2.5 text-[22px] tracking-tight text-slate-400 sm:mx-8 sm:text-[26px]">
              <span className="font-serif">{rt}</span>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
