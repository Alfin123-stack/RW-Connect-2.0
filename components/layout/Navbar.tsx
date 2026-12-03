"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3, Bell, Calendar, ChevronDown, Home, Lock, Megaphone, Menu,
  MessageSquareHeart, Shield, UserCog, UserPlus, X,
} from "lucide-react";
import { BrandLogo } from "../ui/BrandLogo";
import { ThemeToggle } from "../ui/ThemeToggle";
import { NavAuthButton } from "../landing/NavAuthButton";
import { FestivalArt, BoardArt, MailboxArt } from "../landing/illustrations";
import { NAV_LINKS } from "../../constants";
import { useAuth } from "../../hooks/useAuth";
import { cn } from "../../utils";

type Item = { Icon: React.ElementType; title: string; desc: string };
type Menu = {
  items: Item[];
  Art: React.ComponentType<{ className?: string; active?: boolean }>;
  tint: string;
  caption: string;
};

/** Tiga menu berbagi satu panel; isinya cross-fade saat berpindah. */
const MENUS: Menu[] = [
  {
    items: [
      { Icon: Megaphone, title: "Pengumuman", desc: "Kabar resmi dari pengurus RW" },
      { Icon: Calendar, title: "Kalender", desc: "Jadwal kegiatan warga" },
      { Icon: MessageSquareHeart, title: "Aspirasi", desc: "Suara dan laporan warga" },
      { Icon: BarChart3, title: "Statistik", desc: "Ringkasan penanganan" },
    ],
    Art: BoardArt,
    tint: "bg-genteng text-genteng-ink",
    caption: "Lihat semua fitur →",
  },
  {
    items: [
      { Icon: UserPlus, title: "Daftar", desc: "Buat akun dalam dua menit" },
      { Icon: Home, title: "Gabung RT", desc: "Pilih RT dan RW kamu" },
      { Icon: Bell, title: "Terima kabar", desc: "Notifikasi otomatis" },
      { Icon: MessageSquareHeart, title: "Ikut bersuara", desc: "Kirim dan dukung aspirasi" },
    ],
    Art: MailboxArt,
    tint: "bg-kunyit text-kunyit-ink",
    caption: "Panduan: cara kerja RWConnect →",
  },
  {
    items: [
      { Icon: UserCog, title: "Peran yang jelas", desc: "Warga, Ketua RT, Ketua RW, dan admin" },
      { Icon: Bell, title: "Notifikasi", desc: "Info sampai ke semua warga" },
      { Icon: Lock, title: "Data terlindungi", desc: "Nomor HP dan alamat hanya untuk pengurus" },
      { Icon: Shield, title: "Aspirasi anonim", desc: "Kirim tanpa menampilkan nama" },
    ],
    Art: FestivalArt,
    tint: "bg-pandan text-pandan-ink",
    caption: "Kenapa RWConnect →",
  },
];

export function Navbar() {
  const { isLoggedIn, loading } = useAuth();
  const [open, setOpen] = useState<number | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const close = () => {
    setOpen(null);
    setMobile(false);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50" onMouseLeave={() => setOpen(null)}>
      <div
        data-scrolled={scrolled || open !== null || mobile}
        className="nav-surface border-b border-transparent backdrop-blur-[15px]">
        <nav
          className="mx-auto grid h-16 max-w-stage grid-cols-[1fr_auto] items-center gap-3 px-5 md:grid-cols-[1fr_auto_1fr] md:px-0"
          aria-label="Navigasi utama">
          <Link href="/" aria-label="RWConnect — beranda" className="justify-self-start">
            <BrandLogo size="sm" />
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, label }, i) => (
              <li key={href} onMouseEnter={() => setOpen(i)}>
                <a
                  href={href}
                  aria-haspopup="true"
                  aria-expanded={open === i}
                  onFocus={() => setOpen(i)}
                  onClick={close}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[16px] font-[430] leading-[21px] transition-colors duration-200",
                    open === i
                      ? "bg-slate-900/5 text-slate-900"
                      : "text-slate-700 hover:bg-slate-900/[0.03] hover:text-slate-900",
                  )}>
                  {label}
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 opacity-50 transition-transform duration-300", open === i && "rotate-180")}
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-end gap-2">
            <ThemeToggle />
            <div className="hidden md:block">
              {loading ? (
                <div className="h-8 w-28 animate-pulse rounded-full bg-slate-900/5" />
              ) : (
                <NavAuthButton isLoggedIn={isLoggedIn} />
              )}
            </div>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full bg-slate-900/5 text-slate-900 md:hidden"
              aria-label={mobile ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobile}
              onClick={() => setMobile((v) => !v)}>
              {mobile ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Panel mega-menu bersama (desktop) */}
      <div
        className={cn(
          "absolute inset-x-0 top-16 hidden border-b border-slate-200 bg-surface transition-[opacity,visibility,transform] duration-300 ease-smooth md:block",
          open !== null ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}>
        <div className="mx-auto grid max-w-stage py-8">
          {MENUS.map(({ items, Art, tint, caption }, mi) => {
            const on = open === mi;
            return (
              <div
                key={mi}
                aria-hidden={!on}
                className={cn(
                  "col-start-1 row-start-1 grid grid-cols-[1fr_1fr_320px] gap-10 transition-[opacity,transform] duration-500 ease-smooth",
                  on ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
                )}>
                {[items.slice(0, 2), items.slice(2)].map((col, ci) => (
                  <ul key={ci} className="space-y-6">
                    {col.map(({ Icon, title, desc }, k) => (
                      <li
                        key={title}
                        style={{ transitionDelay: on ? `${80 + (ci * 2 + k) * 50}ms` : "0ms" }}
                        className={cn("transition-[opacity,transform] duration-500 ease-smooth", on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}>
                        <a href={NAV_LINKS[mi].href} onClick={close} tabIndex={on ? 0 : -1} className="group flex items-start gap-3">
                          <Icon className="mt-0.5 h-4 w-4 text-slate-500 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-slate-900" aria-hidden />
                          <span>
                            <span className="block text-[15px] text-slate-900 underline-offset-4 group-hover:underline">{title}</span>
                            <span className="block text-[13px] text-slate-500">{desc}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ))}
                <a href={NAV_LINKS[mi].href} onClick={close} tabIndex={on ? 0 : -1} className="group block">
                  <span className={cn("block overflow-hidden rounded-2xl p-3 transition-transform duration-500 ease-smooth group-hover:-translate-y-0.5", tint)}>
                    <Art active={on} className="mx-auto h-28 w-full" />
                  </span>
                  <span className="mt-2 block text-[13px] text-slate-600 group-hover:text-slate-900">{caption}</span>
                </a>
              </div>
            );
          })}
        </div>
      </div>

      {/* Menu mobile */}
      {mobile && (
        <div className="swap absolute inset-x-0 top-16 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-surface px-5 pb-6 pt-2 md:hidden">
          <ul className="divide-y divide-slate-100">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <a href={href} onClick={close} className="block py-4 text-[18px] text-slate-900">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between gap-3">
            {loading ? null : <NavAuthButton isLoggedIn={isLoggedIn} />}
          </div>
        </div>
      )}
    </header>
  );
}
