"use client";

import { ASPIRATION_CATEGORIES, RT_OPTIONS } from "../../constants";
import { FilterBar } from "../ui/FilterBar";

const STATUSES = [
  { value: "baru", label: "Baru" },
  { value: "diproses", label: "Diproses" },
  { value: "selesai", label: "Selesai" },
  { value: "ditolak", label: "Ditolak" },
] as const;

const RT_FILTER = RT_OPTIONS.map((rt) => ({ value: rt, label: `RT ${rt}` }));

interface AspirationFiltersProps {
  currentFilters: {
    category?: string;
    status?: string;
    rt?: string;
    diteruskan?: string;
    search?: string;
  };
}

export function AspirationFilters({ currentFilters }: AspirationFiltersProps) {
  return (
    <FilterBar
      placeholder="Cari judul aspirasi…"
      hasActive={!!(currentFilters.category || currentFilters.status || currentFilters.rt || currentFilters.diteruskan || currentFilters.search)}
      selects={[
        { key: "category", label: "Kategori", value: currentFilters.category, options: ASPIRATION_CATEGORIES, allLabel: "Semua kategori" },
        { key: "status", label: "Status", value: currentFilters.status, options: STATUSES, allLabel: "Semua status" },
        { key: "rt", label: "RT", value: currentFilters.rt, options: RT_FILTER, allLabel: "Semua RT" },
        { key: "diteruskan", label: "Penerusan", value: currentFilters.diteruskan, options: [{ value: "1", label: "Diteruskan ke RW" }], allLabel: "Semua aspirasi" },
      ]}
    />
  );
}
