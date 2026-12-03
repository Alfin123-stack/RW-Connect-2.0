"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Vote } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { FieldLine } from "../ui/FieldLine";
import { FieldError } from "../ui/FieldError";
import { RtSelect } from "../ui/RtSelect";
import { TextAreaField } from "../ui/TextAreaField";
import { useToast } from "../../hooks/useToast";
import { createPoll } from "../../actions/polls";
import { fromWibInput, toWibInput } from "../../utils";

const defaultClose = () => `${toWibInput(new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString()).slice(0, 10)}T20:00`;

/** Tombol dan formulir untuk membuat polling baru (pengurus). */
export function CreatePollButton() {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [closes, setClosesAt] = useState(defaultClose);
  const [rt, setRt] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reset = () => {
    setTitle("");
    setDescription("");
    setOptions(["", ""]);
    setClosesAt(defaultClose());
    setRt("");
    setErrors({});
  };

  const setOption = (i: number, v: string) => setOptions((o) => o.map((x, j) => (j === i ? v : x)));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createPoll({
        title,
        description,
        options: options.map((o) => o.trim()).filter(Boolean),
        closes_at: fromWibInput(closes),
        rt_number: rt || null,
      });
      if (!res.success) {
        setErrors(res.fieldErrors ?? {});
        showToast("error", "Polling belum dibuat", res.error ?? Object.values(res.fieldErrors ?? {})[0] ?? "Periksa isian formulir.");
        return;
      }
      showToast("success", "Polling dibuat", "Warga yang berhak sudah bisa memberi suara.");
      setOpen(false);
      reset();
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" size="md" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden /> Buat polling
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Polling baru" description="Warga memilih satu jawaban. Suara bersifat rahasia dan tidak bisa diubah." dismissible={!pending}>
        <form onSubmit={submit} className="space-y-5 px-6 pb-6 sm:px-8">
          <FieldLine label="Pertanyaan" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} error={errors.title} placeholder="Mis. Jam ronda malam sebaiknya mulai pukul berapa?" />
          <TextAreaField label="Keterangan" optional rows={3} maxLength={1000} counter value={description} onChange={(e) => setDescription(e.target.value)} error={errors.description} />

          <fieldset>
            <legend className="text-[15px] text-slate-600">Pilihan jawaban</legend>
            <div className="mt-2 space-y-2">
              {options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    aria-label={`Pilihan ${i + 1}`}
                    value={o}
                    maxLength={100}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Pilihan ${i + 1}`}
                    className="h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-transparent px-4 text-[16px] text-slate-900 outline-hidden placeholder:text-slate-400 focus:border-slate-900"
                  />
                  {options.length > 2 && (
                    <button type="button" aria-label={`Hapus pilihan ${i + 1}`} onClick={() => setOptions((all) => all.filter((_, j) => j !== i))} className="grid h-10 w-10 place-items-center rounded-full text-slate-500 hover:text-red-700">
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 8 && (
              <button type="button" onClick={() => setOptions((o) => [...o, ""])} className="mt-2 text-[15px] text-slate-700 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">
                + Tambah pilihan
              </button>
            )}
            <FieldError message={errors.options} />
          </fieldset>

          <FieldLine label="Ditutup pada (WIB)" type="datetime-local" value={closes} onChange={(e) => setClosesAt(e.target.value)} error={errors.closes_at} />
          <RtSelect scopeToViewer label="Untuk siapa" allLabel="Seluruh RW" value={rt} onChange={setRt} hint="Hanya warga di RT yang dipilih yang melihat dan memberi suara." />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="lg" onClick={() => setOpen(false)} disabled={pending}>Batal</Button>
            <Button type="submit" size="lg" disabled={pending}>
              <Vote className="h-4 w-4" aria-hidden /> {pending ? "Menyimpan…" : "Buat polling"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
