"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { ChoicePills } from "../ui/ChoicePills";
import { FieldLine } from "../ui/FieldLine";
import { useToast } from "../../hooks/useToast";
import { createIncident } from "../../actions/incidents";
import { toWibInput } from "../../utils";
import { INCIDENT_LABEL, INCIDENT_OPTIONS } from "./labels";

const today = () => toWibInput(new Date().toISOString()).slice(0, 10);

/** Warga melapor kelahiran, kematian, pendatang baru, atau pindah ke Ketua RT. */
export function IncidentFormButton() {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<keyof typeof INCIDENT_LABEL>("pendatang");
  const [name, setName] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createIncident({ kind, person_name: name, event_date: date, note });
      if (!res.success) {
        setErrors(res.fieldErrors ?? {});
        showToast("error", "Laporan belum terkirim", res.error ?? Object.values(res.fieldErrors ?? {})[0] ?? "Periksa isian formulir.");
        return;
      }
      showToast("success", "Laporan terkirim", "Ketua RT sudah diberi tahu.");
      setOpen(false);
      setName("");
      setNote("");
      setErrors({});
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden /> Lapor kejadian
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Lapor kejadian" description="Laporan hanya dilihat Ketua RT dan pengurus RW." dismissible={!pending}>
        <form onSubmit={submit} className="space-y-5 px-6 pb-6 sm:px-8">
          <ChoicePills legend="Jenis kejadian" options={INCIDENT_OPTIONS} value={kind} onChange={setKind} />
          <FieldLine label="Nama yang bersangkutan" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} error={errors.person_name} />
          <FieldLine label="Tanggal kejadian" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.event_date} />
          <FieldLine label="Catatan (boleh dikosongkan)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} error={errors.note} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="lg" onClick={() => setOpen(false)} disabled={pending}>Batal</Button>
            <Button type="submit" size="lg" disabled={pending}>{pending ? "Mengirim…" : "Kirim laporan"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
