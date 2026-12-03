// App Info
// Navigation Routes
export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  ANNOUNCEMENTS: "/dashboard/announcements",
  CALENDAR: "/dashboard/calendar",
  ASPIRATIONS: "/dashboard/aspirations",
  REPORTS: "/dashboard/reports",
  ASK: "/dashboard/tanya",
  POLLS: "/dashboard/polling",
  CASH: "/dashboard/kas",
  INCIDENTS: "/dashboard/kejadian",
  PROFILE: "/dashboard/profile",
  ADMIN: "/dashboard/admin",
} as const;

// Announcement Categories
// CATATAN: icon TIDAK disimpan di sini.
// Mapping icon dilakukan langsung di komponen yang membutuhkan.
export const ANNOUNCEMENT_CATEGORIES = [
  { value: "penting", label: "Penting", color: "red" },
  { value: "kegiatan", label: "Kegiatan", color: "blue" },
  { value: "kesehatan", label: "Kesehatan", color: "green" },
  { value: "keamanan", label: "Keamanan", color: "orange" },
  { value: "sosial", label: "Sosial", color: "purple" },
  { value: "umum", label: "Umum", color: "gray" },
] as const;

// Announcement Priorities
export const ANNOUNCEMENT_PRIORITIES = [
  { value: "tinggi", label: "Tinggi", color: "red" },
  { value: "sedang", label: "Sedang", color: "yellow" },
  { value: "rendah", label: "Rendah", color: "green" },
] as const;

export const EVENT_CATEGORIES = [
  { value: "rapat", label: "Rapat" },
  { value: "kerja_bakti", label: "Kerja Bakti" },
  { value: "posyandu", label: "Posyandu" },
  { value: "arisan", label: "Arisan" },
  { value: "keamanan", label: "Keamanan" },
  { value: "sosial", label: "Sosial" },
  { value: "lainnya", label: "Lainnya" },
] as const;

// Aspiration Categories
export const ASPIRATION_CATEGORIES = [
  { value: "infrastruktur", label: "Infrastruktur" },
  { value: "keamanan", label: "Keamanan" },
  { value: "kebersihan", label: "Kebersihan" },
  { value: "sosial", label: "Sosial" },
  { value: "administrasi", label: "Administrasi" },
  { value: "lainnya", label: "Lainnya" },
] as const;

// Daftar RT
// Jumlah RT di RW ini. Ubah lewat NEXT_PUBLIC_RT_COUNT (default 10).
const RT_COUNT = Math.min(
  Math.max(parseInt(process.env.NEXT_PUBLIC_RT_COUNT ?? "10", 10) || 10, 1),
  99,
);
export const RT_OPTIONS: readonly string[] = Array.from({ length: RT_COUNT }, (_, i) =>
  String(i + 1).padStart(2, "0"),
);

// Derived type helpers
/**
 * Contoh situasi untuk landing. Bukan kutipan warga: tidak ada nama orang dan
 * tidak ada klaim hasil. Ganti dengan kutipan asli (dengan izin) bila sudah ada.
 */
export const TESTIMONIALS = [
  {
    quote: "Jadwal kerja bakti dan rapat RT ada di kalender. Warga tidak perlu menunggu kabar dari grup chat.",
    name: "Kegiatan",
    role: "Kalender RW",
  },
  {
    quote: "Ketua RW membaca aspirasi yang masuk, mengubah statusnya, lalu menulis tanggapan yang bisa dibaca warga.",
    name: "Aspirasi",
    role: "Pengurus RW",
  },
  {
    quote: "Laporan bisa dikirim tanpa nama. Pengurus tetap bisa melihat dan menanggapinya, dan nama pengirim tidak tampil ke warga lain.",
    name: "Anonim",
    role: "Warga"
  },
] as const;

export const NAV_LINKS = [
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#kenapa", label: "Kenapa RWConnect" },
] as const;

export const FOOTER_PLATFORM_LINKS = [
  ["Pengumuman", "/dashboard/announcements"],
  ["Kalender Kegiatan", "/dashboard/calendar"],
  ["Aspirasi Warga", "/dashboard/aspirations"],
  ["Statistik", "/dashboard/reports"],
] as const;

export const FOOTER_ACCOUNT_LINKS = [
  ["Daftar Warga", "/register"],
  ["Masuk", "/login"],
  ["Profil Saya", "/dashboard/profile"],
] as const;

export const FOOTER_ABOUT_LINKS = [
  ["Fitur", "#fitur"],
  ["Cara kerja", "#cara-kerja"],
  ["Kenapa RWConnect", "#kenapa"],
] as const;
