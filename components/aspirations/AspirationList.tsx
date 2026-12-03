"use client";

import { useState } from "react";

import { MessageCircle } from "lucide-react";

import { useToast } from "../../hooks/useToast";

import {
  upvoteAspiration,
  unvoteAspiration,
  updateAspirationStatus,
  deleteAspiration,
} from "../../actions/aspirations";

import { canManageRt, getStatusLabel, isRwStaff } from "../../utils";

import { Pagination } from "../../components/ui/Pagination";

import { useAspirations } from "../../contexts/AspirationContext";

import { AspirationCard } from "./AspirationCard";

import type { AspirationStatus } from "../../types";

interface AspirationListProps {
  total: number;
  page: number;
  limit: number;
  /** Peran dan RT pemakai; menentukan aspirasi mana yang boleh dikelola */
  viewerRole: string | null;
  viewerRt: string | null;
  currentUserId: string;
}

export function AspirationList({
  total,
  page,
  limit,
  viewerRole,
  viewerRt,
  currentUserId,
}: AspirationListProps) {
  const { showToast } = useToast();

  const {
    items,
    isStatusPending,
    hasVoted,
    markVoted,
    markUnvoted,
    optimisticUpvote,
    optimisticUnvote,
    optimisticUpdateStatus,
    optimisticDelete,
    startUpvoteTransition,
    startStatusTransition,
    startDeleteTransition,
  } = useAspirations();

  const [confirmId, setConfirmId] = useState<string | null>(null);

  const handleToggleVote = (id: string) => {
    const alreadyVoted = hasVoted(id);
    const asp = items.find((a) => a.id === id);
    const count = asp?.upvote_count ?? 0;

    // Tanda "sudah mendukung" langsung berubah; hitungan optimistik ada di dalam transisi.
    if (alreadyVoted) markUnvoted(id);
    else markVoted(id);

    startUpvoteTransition(async () => {
      if (alreadyVoted) optimisticUnvote(id);
      else optimisticUpvote(id);

      const result = alreadyVoted ? await unvoteAspiration(id, count) : await upvoteAspiration(id, count);
      if (result.success) return;

      // Hitungan kembali sendiri saat transisi selesai; tanda dukungan dikembalikan di sini.
      if (alreadyVoted) markVoted(id);
      else markUnvoted(id);
      showToast("error", alreadyVoted ? "Dukungan belum dibatalkan" : "Dukungan belum terkirim", "Coba lagi.");
    });
  };

  const handleStatusChange = (id: string, status: AspirationStatus) => {
    startStatusTransition(async () => {
      optimisticUpdateStatus(id, status);

      const result = await updateAspirationStatus(id, status);

      if (!result.success) {
        showToast("error", "Status belum bisa diubah", result.error ?? "Tidak bisa mengubah status saat ini.");

        return;
      }

      showToast(
        "success",
        "Status diperbarui",
        `Status berhasil diubah menjadi "${getStatusLabel(status)}".`,
      );
    });
  };

  const handleDelete = (id: string) => {
    setConfirmId(null);

    startDeleteTransition(async () => {
      optimisticDelete(id);

      const result = await deleteAspiration(id);

      if (!result.success) {
        showToast("error", "Aspirasi belum terhapus", "Coba lagi.");
      } else {
        showToast("success", "Dihapus", "Aspirasi berhasil dihapus.");
      }
    });
  };

  /* Empty state */
  if (items.length === 0) {
    return (
      <div
        className="
          card

          py-12 sm:py-16
          px-4 sm:px-6

          text-center

          rounded-2xl
        ">
        <div
          className="
            flex justify-center
            mb-3
          ">
          <MessageCircle
            className="
              w-9 h-9 sm:w-10 sm:h-10
              text-slate-300
            "
          />
        </div>

        <p
          className="
            font-semibold
            text-slate-700

            text-sm sm:text-base

            mb-1
          ">
          Belum ada aspirasi
        </p>

        <p
          className="
            text-xs sm:text-sm
            text-slate-400
            leading-relaxed
            break-words
          ">
          Kirim aspirasi pertama lewat tombol “Aspirasi baru”.
        </p>
      </div>
    );
  }

  return (
    <div
      className="
        space-y-4
        w-full
      ">
      {/* Cards */}
      {items.map((asp, i) => (
        <AspirationCard
          key={asp.id}
          asp={asp}
          index={i}
          canManage={canManageRt({ role: viewerRole, rt: viewerRt }, asp.rt_number)}
          canDelete={isRwStaff(viewerRole)}
          viewerRole={viewerRole}
          isStatusPending={isStatusPending}
          currentUserId={currentUserId}
          voted={hasVoted(asp.id)}
          confirmId={confirmId}
          onToggleVote={handleToggleVote}
          onStatusChange={handleStatusChange}
          onAskConfirm={setConfirmId}
          onCancelConfirm={() => setConfirmId(null)}
          onDelete={handleDelete}
        />
      ))}

      {/* Pagination */}
      <div
        className="
          pt-2
          overflow-x-auto
        ">
        <Pagination
          current={page}
          total={total}
          limit={limit}
          basePath="/dashboard/aspirations"
        />
      </div>
    </div>
  );
}
