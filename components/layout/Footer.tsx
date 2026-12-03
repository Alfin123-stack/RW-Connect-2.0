import Link from "next/link";
import { BrandMark } from "../ui/BrandLogo";
import {
  FOOTER_ABOUT_LINKS,
  FOOTER_ACCOUNT_LINKS,
  FOOTER_PLATFORM_LINKS,
} from "../../constants/index";

const GROUPS = [
  { title: "Jelajahi", links: FOOTER_PLATFORM_LINKS },
  { title: "Akun", links: FOOTER_ACCOUNT_LINKS },
  { title: "Tentang", links: FOOTER_ABOUT_LINKS },
] as const;

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="w-full bg-slate-100 px-5 py-24 md:px-12 xl:px-20" role="contentinfo">
      <div className="mx-auto max-w-stage">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" aria-label="RWConnect — beranda" className="inline-block text-slate-900">
              <BrandMark className="h-8 w-8" />
            </Link>
          </div>
          {GROUPS.map((g) => (
            <nav key={g.title} aria-label={g.title} className="min-w-0">
              <h4 className="mb-5 text-[16px] font-[480] leading-[21px] text-slate-900">{g.title}</h4>
              <ul>
                {g.links.map(([label, href]) => (
                  <li key={href + label} className="h-10">
                    <Link
                      href={href}
                      className="text-[16px] leading-6 text-slate-500 underline-offset-4 transition-colors duration-150 hover:text-slate-900 hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-2 border-t border-slate-900/10 pt-6 text-[14px] text-slate-500 sm:flex-row sm:justify-between">
          <p>© {year} RWConnect</p>
          <p>Untuk warga satu RW</p>
        </div>
      </div>
    </footer>
  );
}
