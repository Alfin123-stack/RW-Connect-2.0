import type { AnnouncementCategory, AspirationStatus } from "../types";

export function getAnnouncementCategoryColor(category: AnnouncementCategory): string {
  const colorMap: Record<AnnouncementCategory, string> = {
    penting: "bg-red-100 text-red-700 border-red-200",
    kegiatan: "bg-blue-100 text-blue-700 border-blue-200",
    kesehatan: "bg-emerald-100 text-emerald-700 border-emerald-200",
    keamanan: "bg-orange-100 text-orange-700 border-orange-200",
    sosial: "bg-purple-100 text-purple-700 border-purple-200",
    umum: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return colorMap[category] ?? colorMap.umum;
}

export function getStatusLabel(status: AspirationStatus): string {
  const labelMap: Record<AspirationStatus, string> = {
    baru: "Baru",
    diproses: "Sedang Diproses",
    selesai: "Selesai",
    ditolak: "Ditolak",
  };
  return labelMap[status];
}
