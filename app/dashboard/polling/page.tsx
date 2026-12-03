import type { Metadata } from "next";
import { getPolls } from "../../../actions/polls";
import { getCurrentUserRole } from "../../../lib/auth";
import { CreatePollButton } from "../../../components/polling/PollFormModal";
import { PollCard } from "../../../components/polling/PollCard";
import { PageHeader } from "../../../components/ui/PageHeader";

export const metadata: Metadata = { title: "Polling Warga" };

export default async function PollingPage() {
  const [polls, { isAdmin }] = await Promise.all([getPolls(), getCurrentUserRole()]);

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-in space-y-5 sm:space-y-6">
      <PageHeader
        title="Polling Warga"
        description="Ambil keputusan bersama: pengurus bertanya, warga memilih. Suara rahasia dan tidak bisa diubah."
        action={isAdmin ? <CreatePollButton /> : undefined}
      />
      {polls.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-surface px-6 py-14 text-center text-[16px] text-slate-500">
          Belum ada polling. {isAdmin ? "Buat satu untuk menanyakan pendapat warga." : "Pengurus akan membuatnya bila ada yang perlu diputuskan bersama."}
        </p>
      ) : (
        <div className="space-y-4">
          {polls.map((p) => (
            <PollCard key={p.id} poll={p} />
          ))}
        </div>
      )}
    </div>
  );
}
