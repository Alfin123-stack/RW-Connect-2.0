import type { Metadata } from "next";
import { PageHeader } from "../../../components/ui/PageHeader";

import { getAnnouncements } from "../../../actions/announcements";
import { getCurrentUserRole } from "../../../lib/auth";

import type {
  AnnouncementCategory,
  AnnouncementPriority,
} from "../../../types";

import { AnnouncementProvider } from "../../../contexts/AnnouncementContext";

import { CreateAnnouncementButton } from "../../../components/announcements/CreateAnnouncementButton";

import { AnnouncementFilters } from "../../../components/announcements/AnnouncementFilters";

import { AnnouncementList } from "../../../components/announcements/AnnouncementList";

export const metadata: Metadata = {
  title: "Pengumuman",
};

export const revalidate = 60;

// Pengiriman email berjalan setelah respons (after()); beri waktu cukup di hosting serverless.
export const maxDuration = 60;

interface PageProps {
  searchParams: Promise<{
    category?: AnnouncementCategory;
    priority?: AnnouncementPriority;
    search?: string;
    page?: string;
  }>;
}

export default async function AnnouncementsPage({
  searchParams: searchParamsPromise,
}: PageProps) {
  const searchParams = await searchParamsPromise;
  const page = parseInt(searchParams.page ?? "1");

  const limit = 10;

  const [{ items: announcements, total }, { isAdmin }] = await Promise.all([
    getAnnouncements({
      category: searchParams.category,
      priority: searchParams.priority,
      search: searchParams.search,
      page,
      limit,
    }),

    getCurrentUserRole(),
  ]);

  return (
    <AnnouncementProvider initialAnnouncements={announcements}>
      <div
        className="
          space-y-5 sm:space-y-6
          animate-fade-in
          w-full
        ">
        {/* Header */}
        <PageHeader
          title="Pengumuman"
          description="Informasi terkini untuk warga lingkungan RW"
          action={isAdmin ? <CreateAnnouncementButton /> : undefined}
        />

        {/* Filters */}
        <div className="w-full overflow-hidden">
          <AnnouncementFilters currentFilters={searchParams} />
        </div>

        {/* List */}
        <div className="w-full">
          <AnnouncementList
            total={total}
            page={page}
            limit={limit}
          />
        </div>
      </div>
    </AnnouncementProvider>
  );
}
