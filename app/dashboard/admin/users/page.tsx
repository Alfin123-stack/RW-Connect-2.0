import type { Metadata } from "next";

import { PageHeader } from "../../../../components/ui/PageHeader";
import { redirect } from "next/navigation";

import { getAllUsers } from "../../../../actions/users";

import { UserManagementTable } from "../../../../components/admin/UserManagementTable";
import { AiSettingsCard } from "../../../../components/admin/AiSettingsCard";
import { getAiAdminSettings } from "../../../../actions/ai";

export const metadata: Metadata = {
  title: "Kelola Warga",
};

// Pengiriman email berjalan setelah respons (after()); beri waktu cukup di hosting serverless.
export const maxDuration = 60;

export default async function AdminUsersPage() {
  const result = await getAllUsers();

  // unauthenticated / unauthorized
  if (!result) {
    redirect("/dashboard");
  }

  const { users, count, currentUserId, viewerRole } = result;
  const aiSettings = viewerRole === "ketua_rt" ? null : await getAiAdminSettings();
  const pendingCount = users.filter((u: { status?: string }) => u.status === "pending").length;

  return (
    <div
      className="
        space-y-5 sm:space-y-6
        animate-fade-in
        w-full
      ">
      {/* Header */}
      <PageHeader title={viewerRole === "ketua_rt" ? "Warga & Pendaftar RT" : "Kelola Warga"} description={<>{count} warga terdaftar{viewerRole === "ketua_rt" ? " di RT-mu" : " di RWConnect"}
          {pendingCount > 0 && <> · <b className="font-medium text-slate-900">{pendingCount} menunggu persetujuan</b></>}</>} />

      {aiSettings && <AiSettingsCard settings={aiSettings} />}

      {/* Table wrapper */}
      <div
        className="
          w-full
          overflow-x-auto
          rounded-2xl
        ">
        <UserManagementTable users={users} currentUserId={currentUserId} viewerRole={viewerRole} />
      </div>
    </div>
  );
}
