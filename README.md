# 🏘️ RWConnect
_Aplikasi web untuk satu lingkungan RW: pengumuman, kegiatan, aspirasi, polling, kas, dan laporan kejadian warga, dibangun dengan **Next.js**, **React**, dan **Supabase**._

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-green?logo=supabase)
![Vitest](https://img.shields.io/badge/Vitest-5-yellow?logo=vitest)

---

## 📖 Gambaran Umum

**RWConnect** menghubungkan warga dengan pengurus di satu RW. Pengurus menyampaikan pengumuman dan jadwal kegiatan,
warga menyampaikan aspirasi dan ikut memilih lewat polling, bendahara mencatat kas, dan warga bisa melapor kejadian
penting (kelahiran, kematian, pendatang, pindah) kepada Ketua RT.

Aplikasi ini untuk **satu RW saja**. Setiap warga terdaftar ke satu RT, dan setiap RT bisa punya Ketua RT yang
wewenangnya dibatasi pada RT itu. Pendaftar baru harus disetujui pengurus sebelum bisa memakai aplikasi. Tema visual
dijelaskan di [DESIGN.md](./DESIGN.md).

---

## ✨ Fitur

- 🔑 **Akun dan persetujuan** → Daftar dengan email dan kata sandi. Pendaftar menunggu persetujuan Ketua RT atau pengurus RW. Akun yang ditolak tidak bisa masuk.
- 📣 **Pengumuman** → Pengurus menerbitkan pengumuman dengan foto, untuk seluruh RW atau satu RT. Warga mendapat notifikasi, dan email bila diaktifkan.
- 🗓 **Kalender kegiatan** → Rapat, kerja bakti, posyandu, arisan, dan lainnya. Perubahan atau pembatalan memberi tahu warga. Jam selalu dalam WIB.
- 💬 **Aspirasi** → Warga mengirim keluhan atau usulan (boleh dengan foto), saling mendukung, dan melihat statusnya. Pengurus menanggapi. Ketua RT bisa meneruskan aspirasi ke pengurus RW dengan catatan.
- 🗳 **Polling warga** → Pengurus membuat polling untuk seluruh RW atau satu RT. Suara rahasia, dan hasil baru tampil setelah warga memilih atau polling selesai.
- 💰 **Kas** → Catatan pemasukan dan pengeluaran per RT dan kas RW dengan saldo. Hanya pencatatan, bukan tempat membayar. Ketua RT dan bendahara bisa mencatat untuk RT-nya.
- 🧾 **Lapor kejadian** → Warga melapor kelahiran, kematian, pendatang, atau pindah. Hanya pelapor, Ketua RT, dan pengurus RW yang bisa melihat laporan.
- 📊 **Statistik** → Ringkasan aspirasi, waktu penanganan, dan sebaran per RT untuk pengurus.
- 🤖 **Fitur AI (opsional)** → Saran ringkasan, kategori, dan draf tanggapan untuk pengurus, serta Tanya Asisten untuk warga. AI hanya memberi saran dan tidak mengubah apa pun sendiri.
- 📧 **Email (opsional)** → Notifikasi lewat SMTP dengan antrean, percobaan ulang, dan tautan berhenti berlangganan.
- 🌗 **Tema terang dan gelap** → Responsif dari ponsel sampai desktop.

---

## 🏗 Teknologi

**Frontend**
- Next.js 16 (App Router, Server Components, Server Actions)
- React 19
- Tailwind CSS 4
- lucide-react, date-fns

**Backend**
- Supabase: Postgres, Auth, Storage
- Keamanan data lewat Row Level Security (RLS) di database
- Zod untuk validasi input
- nodemailer (SMTP) untuk email

**AI (opsional)**
- Groq atau Cerebras (API kompatibel OpenAI), model bawaan Groq `openai/gpt-oss-120b`

**Alat bantu**
- TypeScript, ESLint, Vitest

---

## ⚡ Memulai

### ✅ Prasyarat
- Node.js `>= 20.9`
- Project Supabase
- Akun SMTP (opsional, untuk email)
- Kunci API Groq atau Cerebras (opsional, untuk fitur AI)

### 📥 Instalasi
```bash
git clone <url-repo-kamu>
cd rwconnect
npm install
```

### 🔐 Variabel lingkungan
Salin `.env.example` menjadi `.env.local`, lalu isi.

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Wajib. Ada di Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Untuk email dan analisis AI di latar belakang. Jangan diberi awalan `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_APP_URL` | URL aplikasi (dipakai untuk tautan di email). Wajib di produksi |
| `NEXT_PUBLIC_RT_COUNT` | Jumlah RT di RW-mu (bawaan 10) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `EMAIL_DAILY_LIMIT` | Email. Kosongkan `SMTP_HOST` untuk mematikan pengiriman |
| `EMAIL_TOKEN_SECRET`, `CRON_SECRET` | Teks acak, mis. `openssl rand -hex 32` |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_DAILY_LIMIT` | Fitur AI. Kosongkan `AI_API_KEY` untuk mematikan seluruh fitur AI |

> Jangan pernah meng-commit `.env.local`. Kunci rahasia hanya boleh ada di server.

### ▶️ Jalankan
```bash
npm run dev      # http://localhost:3000
```

---

## 🗄 Database (Supabase)

Buka **SQL Editor** di dashboard Supabase dan jalankan file di `supabase/migrations/` berurutan. Semuanya aman dijalankan ulang.

| File | Isi |
|---|---|
| `001_init.sql` | Skema, trigger, RLS, view |
| `004_kegiatan_aspirasi.sql` | Notifikasi kegiatan berubah atau dibatalkan, aspirasi ditolak wajib beralasan |
| `005_email_outbox.sql` | Antrean email dan preferensi `email_notifications` |
| `006_storage_foto.sql` | Bucket foto `aspirasi` dan `pengumuman` beserta kebijakannya |
| `007_target_rt.sql` | Tujuan RT untuk pengumuman dan kegiatan, RT pada aspirasi |
| `008_persetujuan_warga.sql` | Status pendaftaran `pending`, `active`, `rejected` |
| `009_laporan.sql` | Fungsi `report_summary` untuk halaman statistik |
| `010_ai.sql` | Sakelar AI, batas pemakaian, kolom saran AI, pencarian aspirasi mirip |
| `011_peran_ketua_rt.sql` | Menambah peran `ketua_rt` dan jenis notifikasi kejadian |
| `012_ketua_rt.sql` | Wewenang Ketua RT per RT, jabatan, aspirasi diteruskan ke RW |
| `013_musyawarah_kas_kejadian.sql` | Polling warga, catatan kas, laporan kejadian |

> Nomor `002` dan `003` sengaja tidak dipakai. Jalankan `011` sendirian dan tunggu sampai selesai sebelum `012`,
> karena nilai enum baru tidak bisa dipakai di proses yang sama.

### 👤 Membuat admin pertama
Daftar lewat `/register` (atau buat akun di Authentication → Users), lalu jalankan `supabase/make_admin.sql` setelah
mengganti emailnya. Setelah itu login ulang.

### 🌱 Data contoh (opsional)
`supabase/seed/seed_contoh.sql` mengisi 5 warga contoh, pengumuman, kegiatan, dan aspirasi. Syaratnya sudah ada satu admin.

> ⚠️ **Jangan dipakai untuk warga sungguhan.** Akun contoh memakai kata sandi yang tertulis di file itu. Ada blok
> "HAPUS DATA CONTOH" di akhir file untuk membersihkannya.

### 🔧 Pengaturan Supabase
- Uji lokal: matikan **Confirm email** di Authentication → Providers → Email supaya pendaftar langsung melihat halaman "menunggu persetujuan".
- Produksi: pasang SMTP sendiri di Authentication → SMTP Settings, karena SMTP bawaan Supabase sangat dibatasi.

---

## 👥 Peran

| Aksi | Warga | Ketua RT | Ketua RW | Admin |
|---|:--:|:--:|:--:|:--:|
| Membaca pengumuman dan kegiatan | ✅ | ✅ | ✅ | ✅ |
| Mengirim dan mendukung aspirasi | ✅ | ✅ | ✅ | ✅ |
| Ikut polling, lihat kas, lapor kejadian | ✅ | ✅ | ✅ | ✅ |
| Pengumuman, kegiatan, polling, tanggapan aspirasi | ❌ | Hanya RT-nya | ✅ | ✅ |
| Mencatat kas | ❌ (bendahara: RT-nya) | RT-nya | ✅ | ✅ |
| Melihat dan menandai laporan kejadian | ❌ | RT-nya | ✅ | ✅ |
| Meneruskan aspirasi ke pengurus RW | ❌ | ✅ | ❌ | ❌ |
| Menyetujui atau menolak pendaftar | ❌ | Warga di RT-nya | ✅ | ✅ |
| Mengubah peran, RT, atau jabatan warga | ❌ | ❌ | ✅ | ✅ |
| Menghapus aspirasi | ❌ | ❌ | ✅ | ✅ |
| Mengubah peran admin dan mengatur fitur AI | ❌ | ❌ | ❌ | ✅ |

Selain peran, warga bisa diberi **jabatan** (ketua, sekretaris, bendahara) oleh pengurus RW. Wewenang ini dipaksakan
di database lewat RLS, bukan hanya disembunyikan di tampilan.

---

## 📧 Email

Email dikirim lewat SMTP biasa. Notifikasi di dalam aplikasi tetap jalan walau email dimatikan.

**Gmail** (sekitar 500 email per hari): aktifkan Verifikasi 2 langkah, buat Sandi aplikasi, lalu isi:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=emailkamu@gmail.com
SMTP_PASS=sandi-aplikasi-16-karakter
EMAIL_FROM="RWConnect <emailkamu@gmail.com>"
EMAIL_DAILY_LIMIT=400
```

**Brevo** (sekitar 300 email per hari): buat SMTP key di brevo.com dan verifikasi alamat pengirim.

```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=login-smtp-dari-brevo
SMTP_PASS=smtp-key
EMAIL_FROM="RWConnect <alamat-pengirim-terverifikasi>"
EMAIL_DAILY_LIMIT=280
```

Batas gratis penyedia bisa berubah. Cek halaman harganya dan sesuaikan `EMAIL_DAILY_LIMIT`.

**Cara kerja:** trigger database membuat notifikasi, notifikasi masuk ke tabel `email_outbox`, lalu dikirim segera.
Email yang gagal dicoba lagi hingga 5 kali oleh `/api/cron/send-emails`. Antrean diklaim dengan
`FOR UPDATE SKIP LOCKED` sehingga tidak terkirim ganda, dan sisa yang melewati batas harian menunggu hari berikutnya
(WIB). Setiap email memuat tautan berhenti berlangganan.

`vercel.json` menjadwalkan penyapu itu sekali sehari. Untuk lebih sering, pakai `supabase/optional_cron_email.sql`
(pg_cron) atau layanan cron luar yang memanggil `GET /api/cron/send-emails` dengan header
`Authorization: Bearer $CRON_SECRET`. Email verifikasi pendaftaran milik Supabase Auth memakai pengaturan SMTP yang
terpisah di dashboard Supabase.

---

## 🤖 Tentang Fitur AI

Semua fitur AI hanya memberi saran. AI tidak mengubah status, tidak menolak atau menerima aspirasi, dan tidak
menerbitkan pengumuman. Kalau AI mati atau kuota habis, aplikasi lainnya tetap berjalan.

| Fitur | Untuk |
|---|---|
| Ringkasan, saran kategori dan urgensi, tanda peringatan, aspirasi mirip | Pengurus |
| Draf tanggapan dan bantuan menulis pengumuman | Pengurus |
| Penjelasan angka statistik | Pengurus |
| Pemeriksaan sebelum kirim (data pribadi, bahasa kasar, aspirasi serupa) | Warga |
| Tanya jawab dari pengumuman dan kegiatan, dengan sumber | Warga |

**Pemasangan:** isi `AI_PROVIDER` dan `AI_API_KEY`, pastikan `010_ai.sql` sudah dijalankan dan
`SUPABASE_SERVICE_ROLE_KEY` terisi. Admin bisa menyalakan dan mematikan AI serta melihat pemakaian di Kelola Warga →
Fitur AI. Bila terminal menampilkan `model_not_found`, isi `AI_MODEL` dengan model yang tersedia di penyedia.

**Pengaman:**
- Nomor telepon, email, dan NIK disamarkan sebelum teks dikirim. Nama penulis tidak dikirim.
- Isi aspirasi diperlakukan sebagai data, bukan perintah. Keluaran AI divalidasi dengan skema Zod.
- Ada batas harian per pengguna per fitur dan batas global `AI_DAILY_LIMIT`, dicek di database.
- Kolom saran AI hanya terlihat oleh pengurus.

> Isi aspirasi warga ikut dikirim ke penyedia AI (setelah data pribadi disamarkan). Baca kebijakan data penyedia
> sebelum mengaktifkannya.

---

## 🧱 Struktur Proyek

```
actions/        Server Actions (announcements, aspirations, events, users, polls, cash, incidents, reports, ...)
app/            Halaman (App Router)
  dashboard/    announcements, aspirations, calendar, polling, kas, kejadian, reports, tanya, profile, admin/users
  api/          cron/send-emails dan unsubscribe
components/     Komponen per area; components/ui berisi bagian yang dipakai ulang
contexts/       Konteks pengguna yang sedang masuk (peran, RT, jabatan)
hooks/          Hook bersama
lib/            auth, email, supabase, validations (Zod), ai
utils/          Format tanggal, RT, teks
supabase/       migrations, seed, make_admin.sql
tests/          Vitest
```

```
Browser ─► halaman (Server Components)
             │ Server Actions
             ▼
        cek sesi dan peran ─► Zod ─► Supabase (RLS) ─► Postgres
             └──────────────► Storage (foto)
```

---

## 🚀 Deploy

1. Push ke GitHub dan impor repo ke hosting (mis. Vercel).
2. Isi semua variabel lingkungan di atas, dengan `NEXT_PUBLIC_APP_URL` berisi domain produksi.
3. Jalankan migrasi `001` sampai `013` di Supabase, lalu buat admin pertama.
4. Ganti kata sandi admin, dan hapus akun contoh bila seed dijalankan.
5. Kirim satu pengumuman ke akunmu sendiri dan cek kotak masuk serta folder spam.
6. Bila perlu, tambahkan domain produksi ke `experimental.serverActions.allowedOrigins` di `next.config.mjs`.
7. Ganti contoh situasi di halaman depan (`constants/index.ts`) dengan teks yang sesuai RW-mu.

---

## 📝 Catatan

- Jam kegiatan di formulir selalu dianggap WIB (Asia/Jakarta) dan disimpan sebagai `timestamptz`.
- Warga yang sudah disetujui tidak bisa pindah RT sendiri. Perpindahan lewat pengurus RW.
- Aplikasi ini belum diuji pada project Supabase sungguhan, Groq, atau SMTP sungguhan. Uji satu alur per peran setelah dipasang.

---

## 📜 Skrip

| Perintah | Keterangan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | Menjalankan ESLint |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan tes Vitest |

`npm test` mencakup template email, token, antrean, validasi, zona waktu, otorisasi action, wewenang per RT, dan alur AI.
