import type { Metadata } from "next";
import { getIncidents } from "../../../actions/incidents";
import { getCurrentUserRole } from "../../../lib/auth";
import { IncidentFormButton } from "../../../components/kejadian/IncidentFormModal";
import { IncidentList } from "../../../components/kejadian/IncidentList";
import { PageHeader } from "../../../components/ui/PageHeader";

export const metadata: Metadata = { title: "Lapor Kejadian" };

export default async function KejadianPage() {
  const [items, me] = await Promise.all([getIncidents(), getCurrentUserRole()]);

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-in space-y-5 sm:space-y-6">
      <PageHeader
        title="Lapor Kejadian"
        description="Kabari Ketua RT soal kelahiran, kematian, pendatang baru, atau warga yang pindah supaya data RT tetap benar. Laporan hanya dilihat Ketua RT dan pengurus RW."
        action={<IncidentFormButton />}
      />
      {items.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-surface px-6 py-14 text-center text-[16px] text-slate-500">Belum ada laporan.</p>
      ) : (
        <IncidentList items={items} userId={me?.userId ?? ""} />
      )}
    </div>
  );
}
