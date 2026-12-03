import type { Metadata } from "next";
import { PageHeader } from "../../../components/ui/PageHeader";

import {
  getAspirations,
  getVotedAspirationIds,
} from "../../../actions/aspirations";

import { getCurrentUserRole } from "../../../lib/auth";

import type { AspirationCategory, AspirationStatus } from "../../../types";

import { AspirationProvider } from "../../../contexts/AspirationContext";

import { AspirationList } from "../../../components/aspirations/AspirationList";

import { AspirationFormModal } from "../../../components/aspirations/AspirationFormModal";

import { AspirationFilters } from "../../../components/aspirations/AspirationFilters";

export const metadata: Metadata = {
  title: "Aspirasi & Laporan",
};

// Pengiriman email berjalan setelah respons (after()); beri waktu cukup di hosting serverless.
export const maxDuration = 60;

interface PageProps {
  searchParams: Promise<{
    category?: AspirationCategory;
    status?: AspirationStatus;
    rt?: string;
    diteruskan?: string;
    search?: string;
    page?: string;
  }>;
}

export default async function AspirationsPage({
  searchParams: searchParamsPromise,
}: PageProps) {
  const searchParams = await searchParamsPromise;
  const page = parseInt(searchParams.page ?? "1");

  const limit = 10;

  const [{ items: aspirations, total }, { userId, role, rt }, votedIds] =
    await Promise.all([
      getAspirations({
        category: searchParams.category,

        status: searchParams.status,

        rt: searchParams.rt,

        escalated: searchParams.diteruskan === "1",

        search: searchParams.search,

        page,

        limit,
      }),

      getCurrentUserRole(),

      getVotedAspirationIds(),
    ]);

  return (
    <AspirationProvider
      initialAspirations={aspirations}
      initialVotedIds={votedIds}>
      <div
        className="
          space-y-5 sm:space-y-6
          animate-fade-in
          w-full
          min-w-0
        ">
        {/* Header */}
        <PageHeader
          title="Aspirasi & Laporan"
          description="Kirim keluhan atau usulan untuk lingkunganmu, lalu pantau tanggapannya"
          action={<AspirationFormModal />}
        />

        {/* Filters */}
        <div className="w-full min-w-0">
          <AspirationFilters currentFilters={searchParams} />
        </div>

        {/* List */}
        <div className="w-full min-w-0">
          <AspirationList
            total={total}
            page={page}
            limit={limit}
            viewerRole={role}
            viewerRt={rt}
            currentUserId={userId ?? ""}
          />
        </div>
      </div>
    </AspirationProvider>
  );
}
