"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { ChoicePills } from "../ui/ChoicePills";
import { FieldLine } from "../ui/FieldLine";
import { RtSelect } from "../ui/RtSelect";
import { useToast } from "../../hooks/useToast";
import { createCashEntry } from "../../actions/cash";
import { toWibInput } from "../../utils";

const KINDS = [
  { value: "masuk", label: "Pemasukan" },
  { value: "keluar", label: "Pengeluaran" },
] as const;

const today = () => toWibInput(new Date().toISOString()).slice(0, 10);

/** Tombol dan formulir untuk mencatat satu pemasukan atau pengeluaran kas. */
export function CashFormButton() {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<"masuk" | "keluar">("masuk");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today);
  const [rt, setRt] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = amount.replace(/\D/g, "");
    startTransition(async () => {
      const res = await createCashEntry({
        rt_number: rt || null,
        kind,
        amount: digits ? Number(digits) : 0,
        description,
        entry_date: date,
      });
      if (!res.success) {
        setErrors(res.fieldErrors ?? {});
        showToast("error", "Catatan belum tersimpan", res.error ?? Object.values(res.fieldErrors ?? {})[0] ?? "Periksa isian formulir.");
        return;
      }
      showToast("success", "Tercatat", "Warga yang berhak bisa melihatnya di halaman Kas.");
      setOpen(false);
      setAmount("");
      setDescription("");
      setErrors({});
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden /> Catat kas
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Catat kas" description="Hanya pencatatan. Aplikasi tidak memproses pembayaran." dismissible={!pending}>
        <form onSubmit={submit} className="space-y-5 px-6 pb-6 sm:px-8">
          <ChoicePills legend="Jenis" options={KINDS} value={kind} onChange={setKind} />
          <FieldLine
            label="Nominal (rupiah)"
            inputMode="numeric"
            value={amount ? Number(amount.replace(/\D/g, "")).toLocaleString("id-ID") : ""}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            placeholder="500.000"
            prefix="Rp"
          />
          <FieldLine label="Keterangan" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} error={errors.description} placeholder="Mis. Iuran kebersihan Desember" />
          <FieldLine label="Tanggal" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} error={errors.entry_date} />
          <RtSelect scopeToViewer label="Kas milik" allLabel="Kas RW" value={rt} onChange={setRt} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="lg" onClick={() => setOpen(false)} disabled={pending}>Batal</Button>
            <Button type="submit" size="lg" disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
