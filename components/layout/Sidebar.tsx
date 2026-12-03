"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Megaphone,
  Calendar,
  MessageSquarePlus,
  BarChart3,
  Sparkles,
  X,
  Menu,
  Users,
  Vote,
  Wallet,
  ClipboardList,
} from "lucide-react";
import { User } from "../../types";
import { cn, formatRT, isStaffRole, roleLabel } from "../../utils";
import { ROUTES } from "../../constants";
import { BrandLogo } from "../ui/BrandLogo";

interface SidebarProps {
  user: User;
}

const navItems = [
  { href: ROUTES.DASHBOARD, icon: LayoutDashboard, label: "Dashboard", exact: true },
  { href: ROUTES.ANNOUNCEMENTS, icon: Megaphone, label: "Pengumuman" },
  { href: ROUTES.CALENDAR, icon: Calendar, label: "Kalender Kegiatan" },
  { href: ROUTES.ASPIRATIONS, icon: MessageSquarePlus, label: "Aspirasi & Laporan" },
  { href: ROUTES.POLLS, icon: Vote, label: "Polling Warga" },
  { href: ROUTES.CASH, icon: Wallet, label: "Kas" },
  { href: ROUTES.INCIDENTS, icon: ClipboardList, label: "Lapor Kejadian" },
  { href: ROUTES.REPORTS, icon: BarChart3, label: "Statistik" },
  { href: ROUTES.ASK, icon: Sparkles, label: "Tanya Asisten" },
];

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const isAdmin = isStaffRole(user.role);
  const adminItems = [
    { href: "/dashboard/admin/users", icon: Users, label: user.role === "ketua_rt" ? "Warga & Pendaftar RT" : "Kelola Warga" },
  ];

  const initial = (user.full_name?.trim()[0] ?? "W").toUpperCase();
  const label = roleLabel(user.role);
  const itemClass = (active: boolean) =>
    cn(
      "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[16px] transition-colors duration-150",
      "before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-full before:transition-colors",
      active
        ? "bg-slate-900/[0.04] text-slate-900 before:bg-accent"
        : "text-slate-600 before:bg-transparent hover:bg-slate-900/[0.04] hover:text-slate-900",
    );

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-3 pt-6">
        <BrandLogo />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Menu dashboard">
        <p className="px-3 pb-2 text-[13px] text-slate-500">Balai</p>
        <div className="space-y-0.5">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item.href, item.exact) ? "page" : undefined} className={itemClass(isActive(item.href, item.exact))}>
              <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} />
              <span className="flex-1 truncate">{item.label}</span>
            </Link>
          ))}
        </div>
        {isAdmin && (
          <>
            <p className="px-3 pb-2 pt-7 text-[13px] text-slate-500">Pengurus</p>
            <div className="space-y-0.5">
              {adminItems.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item.href) ? "page" : undefined} className={itemClass(isActive(item.href))}>
                  <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} />
                  <span className="flex-1 truncate">{item.label}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </nav>

      <Link href={ROUTES.PROFILE} onClick={() => setOpen(false)} className="m-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-surface p-3 transition-colors hover:border-slate-300">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-pandan font-serif text-[20px] text-pandan-ink" aria-hidden>{initial}</span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] text-slate-900">{user.full_name}</span>
          <span className="block truncate text-[13px] text-slate-500">{user.rt_number ? `${formatRT(user.rt_number)} · ` : ""}{label}</span>
        </span>
      </Link>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-slate-50 border-r border-slate-200 z-30">
        {navContent}
      </aside>

      {/* Mobile FAB toggle */}
      <button
        title="Buka menu"
        onClick={() => setOpen(true)}
        className="lg:hidden fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-slate-900 text-ink-fg shadow-floating  flex items-center justify-center active:scale-95 transition-transform"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {open && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-xs z-40"
            onClick={() => setOpen(false)}
          />
          <aside className="lg:hidden fixed inset-y-0 left-0 w-[280px] sm:w-72 bg-surface z-50 shadow-floating flex flex-col animate-slide-in">
            <button
              title="Tutup menu"
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4 text-slate-500" />
            </button>
            {navContent}
          </aside>
        </>
      )}
    </>
  );
}