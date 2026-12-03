import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "../../lib/supabase/server";
import { BrandLogo } from "../../components/ui/BrandLogo";
import { KawungBand } from "../../components/ui/KawungBand";
import { SignOutButton } from "../../components/auth/SignOutButton";

export const metadata: Metadata = { title: "Menunggu persetujuan", robots: { index: false } };

export default async function PendingApprovalPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("full_name, status")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.status || profile.status === "active") redirect("/dashboard");

  const rejected = profile.status === "rejected";
  const first = (profile.full_name ?? "Warga").split(" ")[0];

  return (
    <main className="grid min-h-screen place-items-center bg-bg px-5 py-16">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-interface">
        <KawungBand height={10} />
        <div className="p-8 sm:p-10">
          <div className="mb-8">
            <BrandLogo />
          </div>
          <p className="text-[13px] uppercase tracking-[0.14em] text-accent">
            {rejected ? "Pendaftaran belum disetujui" : "Menunggu persetujuan"}
          </p>
          <h1 className="mt-2 text-[32px] leading-[1.15] text-slate-900 sm:text-[38px]">
            {rejected ? `Maaf, ${first}.` : `Terima kasih, ${first}.`}
          </h1>
          {rejected ? (
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
              Pengurus belum dapat memverifikasi pendaftaranmu. Hubungi Ketua RT atau pengurus RW di lingkunganmu untuk
              informasi lebih lanjut atau untuk meminta pendaftaran diperiksa ulang.
            </p>
          ) : (
            <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
              Pendaftaranmu sudah kami terima. Pengurus RW akan memeriksanya dulu supaya hanya warga setempat yang
              bergabung. Kamu akan menerima email begitu akunmu disetujui, lalu bisa langsung masuk.
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <SignOutButton />
          </div>
        </div>
      </div>
    </main>
  );
}
