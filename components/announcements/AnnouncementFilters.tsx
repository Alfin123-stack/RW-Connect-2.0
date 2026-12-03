"use client";

import type { AnnouncementCategory, AnnouncementPriority } from "../../types";
import { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PRIORITIES } from "../../constants";
import { FilterBar } from "../ui/FilterBar";

interface AnnouncementFiltersProps {
  currentFilters: {
    category?: AnnouncementCategory;
    priority?: AnnouncementPriority;
    search?: string;
  };
}

export function AnnouncementFilters({ currentFilters }: AnnouncementFiltersProps) {
  return (
    <FilterBar
      placeholder="Cari judul pengumuman…"
      hasActive={!!(currentFilters.category || currentFilters.priority || currentFilters.search)}
      selects={[
        { key: "category", label: "Kategori", value: currentFilters.category, options: ANNOUNCEMENT_CATEGORIES, allLabel: "Semua kategori" },
        { key: "priority", label: "Prioritas", value: currentFilters.priority, options: ANNOUNCEMENT_PRIORITIES, allLabel: "Semua prioritas" },
      ]}
    />
  );
}
