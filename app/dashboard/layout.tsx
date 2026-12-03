import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "../../lib/supabase/server";
import { User } from "../../types";
import { Sidebar } from "../../components/layout/Sidebar";
import { TopBar } from "../../components/layout/TopBar";
import { AiProvider } from "../../contexts/AiContext";
import { ViewerProvider } from "../../contexts/ViewerContext";
import { normalizeRT } from "../../utils";
import { getAiAvailability } from "../../lib/ai/status";

// Memberi waktu cukup untuk pengiriman email via after() di semua halaman dashboard.
export const maxDuration = 60;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", authUser.id)
    .single();

  // Akun yang belum disetujui (atau ditolak) tidak boleh melihat dashboard.
  // (Dijaga juga di database lewat RLS; ini hanya mengarahkan ke halaman yang jelas.)
  if (profile?.status && profile.status !== "active") redirect("/menunggu-persetujuan");

  const user: Partial<User> = profile ?? {
    id: authUser.id,
    email: authUser.email ?? "",
    full_name: authUser.user_metadata?.full_name ?? "Warga",
    role: "warga",
  };

  const aiEnabled = await getAiAvailability(supabase);

  return (
    <AiProvider enabled={aiEnabled}>
    <ViewerProvider viewer={{ role: user.role ?? null, rt: normalizeRT(user.rt_number), jabatan: user.jabatan ?? null }}>
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar user={user as User} />

      <div className="flex-1 flex flex-col min-h-screen lg:ml-64 min-w-0">
        <TopBar user={user as User} />
        <main className="flex-1 p-3 sm:p-4 lg:p-6 xl:p-8 overflow-x-hidden">
          {children}
        </main>
        <footer className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-100 bg-surface">
          <p className="text-xs text-slate-400 text-center">
            © {new Date().getFullYear()} RWConnect
          </p>
        </footer>
      </div>
    </div>
    </ViewerProvider>
    </AiProvider>
  );
}
