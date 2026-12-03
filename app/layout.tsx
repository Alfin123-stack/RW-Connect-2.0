import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ToastProvider } from "../components/ui/ToastProvider";

/**
 * Font self-hosted (lisensi SIL OFL 1.1 — lihat app/fonts/LICENSE-*.txt).
 * - Young Serif                 → judul (serif hangat, hanya bobot 400)
 * - Atkinson Hyperlegible Next  → isi & UI (dirancang Braille Institute demi keterbacaan,
 *                                 cocok untuk warga lansia)
 */
const sans = localFont({
  src: "./fonts/AtkinsonHyperlegibleNext-Variable.woff2",
  variable: "--font-sans",
  weight: "200 800",
  display: "swap",
});

const serif = localFont({
  src: "./fonts/YoungSerif-Regular.woff2",
  variable: "--font-serif",
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RWConnect: pengumuman dan aspirasi warga RW",
    template: "%s | RWConnect",
  },
  description:
    "Pengumuman, kalender kegiatan, dan aspirasi warga satu RW di satu tempat.",
  keywords: ["rwconnect", "informasi warga", "pengumuman", "rw", "rt", "aspirasi warga"],
  authors: [{ name: "RWConnect Team" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1716" },
  ],
};

/** Menetapkan tema sebelum paint (tanpa kedip): pilihan tersimpan → kalau belum ada, ikuti sistem. */
const THEME_INIT = `(function(){try{var t=localStorage.getItem("rw-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${sans.variable} ${serif.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="min-h-screen bg-bg font-sans text-slate-900 antialiased">
        <noscript>
          <style>{`.reveal,.pop{opacity:1!important;transform:none!important;filter:none!important}.split-i{transform:none!important}.grow-x{transform:none!important}.ring-arc{stroke-dashoffset:var(--to)!important}`}</style>
        </noscript>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
