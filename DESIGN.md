# RWConnect — Design System "Kampung Fajar"

Hangat, membumi, dan mudah dibaca semua usia. Warna diambil dari lingkungan RW:
genteng, kunyit, daun pandan, dan nila batik. Judul memakai serif yang bersahabat,
ilustrasi digambar sendiri dengan pola batik kawung sebagai ciri khas.

## Tema terang & gelap

- Terang = **"Siang di balai warga"**, gelap = **"Malam ronda"**.
- Dipilih lewat `data-theme` pada `<html>`; default mengikuti sistem, pilihan pengguna disimpan di
  `localStorage` (`rw-theme`). Skrip kecil di `<head>` (`app/layout.tsx`) memasang tema **sebelum paint**
  sehingga tidak berkedip. Tombol: `components/ui/ThemeToggle.tsx`, logika: `hooks/useTheme.ts`.
- Semua warna adalah CSS variable (`app/globals.css`, status/merah/kuning/hijau di `app/theme-status.css`).
  Palet Tailwind `slate` dan `blue` dipetakan ke variable itu, jadi komponen yang memakai `slate-*`/`blue-*`
  otomatis ikut tema. Tema gelap membalik skala status (50↔950) dan membiarkan 400–600 agar tombol solid tetap kuat.

## Token

| Peran | Terang | Gelap |
| --- | --- | --- |
| Canvas `bg` | `#fbf8f2` | `#0e1716` |
| Permukaan `surface` | `#fffdf9` | `#152321` |
| Ink `slate-900` | `#1f2b28` | `#f1ede4` |
| Teks sekunder `slate-500` | `#5b6761` | `#a9b3ac` |
| Label `slate-400` | `#66716b` | `#93a09a` |
| Teks pada tombol ink `ink-fg` | `#fbf8f2` | `#0e1716` |
| Aksen terakota `accent` | `#b4482a` | `#ee8a63` |
| Tint genteng | `#f5d5c2` / teks `#6a2a12` | `#3a2218` / `#f4c5ab` |
| Tint pandan | `#d3e6d5` / teks `#1d4a33` | `#1e3a2d` / `#c4e6ce` |
| Tint kunyit | `#f4e2a4` / teks `#5a4300` | `#3c3414` / `#f1dd8c` |
| Bab gelap `night` | `#0f1a19` | `#0a1110` |
| Nila (info, tautan) `blue-600` | `#435a92` | `#9eabd0` |

Semua pasangan teks–latar sudah diuji kontrasnya (WCAG AA ≥ 4,5:1 untuk teks, ≥ 3:1 untuk aksen) di kedua tema.
Aksen dipakai untuk tautan, angka sorot, dan ilustrasi — bukan untuk tombol.

## Tipografi

- **Young Serif** — judul (`font-serif`, hanya bobot 400; hierarki lewat ukuran, bukan bold).
- **Atkinson Hyperlegible Next** — isi & UI (400 / 450 / 500). Dirancang Braille Institute untuk
  keterbacaan; angkanya jelas untuk statistik dan nyaman bagi warga lansia.
- Kedua font berlisensi **SIL OFL 1.1** dan di-host sendiri di `app/fonts/` (lisensi disertakan).

Skala judul: `.display-hero` 88px, `.display-chapter` 64px, `.display-split` 56px, `.display-quote` 44px
(responsif lewat `clamp()`).

## Bentuk & kedalaman

Kapsul `9999px` untuk tombol; panel fitur 24px; panel kecil 16px. Kedalaman lewat garis rambut
(`border-slate-200`), hanya dua shadow: `shadow-interface` dan `shadow-floating`.

## Ilustrasi

Semua orisinal (`components/landing/illustrations.tsx`): gambar tampak depan seperti sketsa denah kampung,
garis tinta 1,4px, bidang kertas, dan **satu pita pola batik kawung**.
`BoardArt` (papan pengumuman), `MailboxArt` (kotak aspirasi), `FestivalArt` (umbul-umbul & balai),
`KampungScene` (pemandangan testimoni — ganti dengan foto asli bila ada), `GapuraArt` (gapura RW yang
membuka mengikuti scroll). Bagian-bagiannya merakit/terurai (`.part`) saat kartu aktif/nonaktif.

## Motion

Hormat pada `prefers-reduced-motion`; aturannya ada di **paling bawah** `globals.css`.

| Efek | Di mana | Cara kerja |
| --- | --- | --- |
| **Hero pinned** | `HeroSection.tsx` | Hanya `lg+`. Section ±440vh dengan isi `sticky`; `useScrollLinked` menulis CSS variable (`--p`, `--tx`, `--e`, `--w`, `--chat`, …) tiap frame. Urutan: judul memudar → kartu terbang & menyatu → aspirasi diketik → perjalanan status sampai selesai. |
| **Atmosfer fajar** | `.sky` | 5 blob blur (terakota · kunyit · pandan) melayang pelan + paralaks. |
| **Judul per kata** | `SplitHeading` | Kata naik dari balik topeng saat masuk viewport. |
| **Blok muncul** | `Reveal` | Fade + naik + blur-lepas, bertahap lewat `delay`. |
| **Kartu konsep** | `FeaturesSection` | Autoplay (genteng → kunyit → pandan); hover/fokus mengambil alih; ilustrasi merakit. |
| **Tab + progress** | `Tabs.tsx` | Garis progres autoplay; berhenti saat hover/fokus dan setelah pengguna memilih. |
| **Diagram gelap** | `WhySection` | Garis putus-putus mengalir; node menyorot sesuai tab. |
| **Gapura** | `GapuraIllustration` | Daun gerbang membuka/menutup mengikuti scroll (dua arah). |
| **Mega-menu** | `layout/Navbar.tsx` | Satu panel, tiga menu cross-fade; navbar makin pekat setelah scroll. |

Layar < 1024px dan reduced-motion: hero jadi alur biasa dengan dashboard statis, semua konten langsung terlihat,
gapura terbuka.
