import type { Metadata } from "next";

import { PageHeader } from "../../../components/ui/PageHeader";
import { redirect } from "next/navigation";

import { getCurrentUserProfile } from "../../../actions/users";

import { ProfileForm } from "../../../components/profile/ProfileForm";

export const metadata: Metadata = {
  title: "Profil Saya",
};

export default async function ProfilePage() {
  const profile = await getCurrentUserProfile();

  // no active session
  if (!profile) {
    redirect("/login");
  }

  return (
    <div
      className="
        w-full
        max-w-5xl
        space-y-5 sm:space-y-6
        animate-fade-in
      ">
      {/* Header */}
      <PageHeader title="Profil Saya" description="Kelola informasi profil dan akun kamu" />

      {/* Form */}
      <div className="w-full min-w-0">
        <ProfileForm user={profile} />
      </div>
    </div>
  );
}
