import type { Metadata } from "next";
import { getCashBalances, getCashEntries } from "../../../actions/cash";
import { getCurrentUserProfile } from "../../../actions/users";
import { CashFormButton } from "../../../components/kas/CashFormModal";
import { CashLedger } from "../../../components/kas/CashLedger";
import { PageHeader } from "../../../components/ui/PageHeader";
import { canWriteCash, isRwStaff, normalizeRT } from "../../../utils";

export const metadata: Metadata = { title: "Kas" };

export default async function KasPage() {
  const [entries, balances, profile] = await Promise.all([getCashEntries(), getCashBalances(), getCurrentUserProfile()]);
  const rt = normalizeRT(profile?.rt_number);
  // Bisa mencatat: pengurus RW (kas RW atau RT mana pun), atau Ketua RT/bendahara untuk RT-nya
  const canWrite = isRwStaff(profile?.role) || canWriteCash({ role: profile?.role, rt, jabatan: profile?.jabatan }, rt);

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-in space-y-5 sm:space-y-6">
      <PageHeader
        title="Kas"
        description="Pemasukan dan pengeluaran kas RT dan RW, supaya semua warga bisa melihat ke mana uang iuran dipakai. Hanya pencatatan, bukan tempat membayar."
        action={canWrite ? <CashFormButton /> : undefined}
      />
      {entries.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-surface px-6 py-14 text-center text-[16px] text-slate-500">
          Belum ada catatan kas. {canWrite ? "Catat pemasukan atau pengeluaran pertama." : "Bendahara atau pengurus yang mencatatnya di sini."}
        </p>
      ) : (
        <CashLedger entries={entries} balances={balances} />
      )}
    </div>
  );
}
