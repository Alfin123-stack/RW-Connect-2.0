import type { Metadata } from "next";
import Link from "next/link";
import { getEmailConfig } from "../../lib/email/config";
import { verifyUnsubscribeToken } from "../../lib/email/token";
import { UnsubscribeForm } from "../../components/auth/UnsubscribeForm";
import { BrandLogo } from "../../components/ui/BrandLogo";

export const metadata: Metadata = { title: "Berhenti berlangganan email", robots: { index: false } };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const valid = !!verifyUnsubscribeToken(token, getEmailConfig().tokenSecret);

  return (
    <main className="grid min-h-screen place-items-center bg-bg px-5 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-surface p-8 shadow-interface">
        <div className="mb-8">
          <BrandLogo />
        </div>
        {valid ? (
          <UnsubscribeForm token={token} />
        ) : (
          <div>
            <h1 className="text-[30px] leading-tight text-slate-900">Tautan tidak valid</h1>
            <p className="mt-3 text-[17px] text-slate-600">
              Tautan berhenti berlangganan ini rusak atau sudah tidak berlaku. Kamu bisa mematikan email notifikasi
              langsung dari halaman Profil setelah masuk.
            </p>
            <Link href="/dashboard/profile" className="mt-6 inline-block text-[16px] text-slate-900 underline decoration-accent decoration-2 underline-offset-4">
              Buka Profil
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
