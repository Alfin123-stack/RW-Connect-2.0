"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { FieldLine } from "../ui/FieldLine";
import { RtSelect } from "../ui/RtSelect";
import { useToast } from "../../hooks/useToast";
import { createEvent, updateEvent } from "../../actions/events";
import { EVENT_CATEGORIES } from "../../constants";
import { cn, fromWibInput, toWibInput, wibDayStart } from "../../utils";
import type { CalendarEvent, CreateEventPayload, EventCategory } from "../../types";

interface FormState {
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  allDay: boolean;
  /** datetime-local ("YYYY-MM-DDTHH:mm") atau date ("YYYY-MM-DD") bila seharian */
  start: string;
  end: string;
  target_rt: string;
}

function initialState(event?: CalendarEvent | null): FormState {
  if (!event) {
    const wibNow = toWibInput(new Date(Date.now() + 24 * 3600 * 1000).toISOString());
    return {
      title: "",
      description: "",
      category: "rapat",
      location: "",
      allDay: false,
      start: `${wibNow.slice(0, 10)}T09:00`,
      end: "",
      target_rt: "",
    };
  }
  const allDay = event.is_all_day;
  const cut = (iso?: string) => (iso ? (allDay ? toWibInput(iso).slice(0, 10) : toWibInput(iso)) : "");
  return {
    title: event.title,
    description: event.description ?? "",
    category: event.category,
    location: event.location ?? "",
    allDay,
    start: cut(event.start_date),
    end: cut(event.end_date),
    target_rt: event.target_rt ?? "",
  };
}

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Bila diisi → mode ubah; bila tidak → mode buat. */
  event?: CalendarEvent | null;
}

export function EventFormModal({ open, onClose, event }: EventFormModalProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<FormState>(() => initialState(event));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const editing = !!event;

  // Setiap kali modal dibuka → mulai dari data terbaru
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset form saat modal dibuka
      setForm(initialState(event));
      setErrors({});
    }
  }, [open, event]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: "" }));
  };

  const toggleAllDay = (allDay: boolean) => {
    setForm((p) => ({
      ...p,
      allDay,
      start: allDay ? p.start.slice(0, 10) : `${p.start.slice(0, 10)}T09:00`,
      end: allDay ? p.end.slice(0, 10) : p.end ? `${p.end.slice(0, 10)}T12:00` : "",
    }));
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = "Nama kegiatan wajib diisi";
    if (!form.start) e.start_date = "Tanggal mulai wajib diisi";
    if (form.start && form.end && form.end < form.start) e.end_date = "Waktu selesai tidak boleh sebelum waktu mulai";
    return e;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const clientErrors = validate();
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    const toIso = (v: string) => (form.allDay ? wibDayStart(v.slice(0, 10)) : fromWibInput(v));
    const payload: CreateEventPayload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      category: form.category,
      location: form.location.trim() || undefined,
      start_date: toIso(form.start),
      end_date: form.end ? toIso(form.end) : undefined,
      is_all_day: form.allDay,
      target_rt: form.target_rt || null,
    };

    startTransition(async () => {
      const res = editing ? await updateEvent(event!.id, payload) : await createEvent(payload);
      if (!res.success) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        showToast("error", "Gagal menyimpan", res.error ?? "Periksa isian formulir.");
        return;
      }
      showToast(
        "success",
        editing ? "Kegiatan diperbarui" : "Kegiatan ditambahkan",
        editing ? "Perubahan sudah tersimpan." : "Warga akan diberi tahu lewat notifikasi.",
      );
      onClose();
      router.refresh();
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? "Ubah kegiatan" : "Tambah kegiatan"}
      description={editing ? "Warga diberi tahu bila jadwal atau lokasi berubah." : "Warga akan menerima notifikasi (dan email bila aktif)."}>
      <form onSubmit={submit} noValidate className="space-y-6 px-6 pb-8 sm:px-8">
        <FieldLine
          label="Nama kegiatan"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          maxLength={150}
          placeholder="Contoh: Kerja bakti membersihkan selokan"
          error={errors.title}
          autoFocus
        />

        <fieldset>
          <legend className="text-[15px] text-slate-600">Jenis kegiatan</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {EVENT_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={form.category === c.value}
                onClick={() => set("category", c.value as EventCategory)}
                className={cn(
                  "h-9 rounded-full border px-4 text-[15px] transition-colors",
                  form.category === c.value
                    ? "border-slate-900 bg-slate-900 text-ink-fg"
                    : "border-slate-300 text-slate-700 hover:border-slate-900",
                )}>
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-center gap-3 text-[16px] text-slate-700">
          <input
            type="checkbox"
            checked={form.allDay}
            onChange={(e) => toggleAllDay(e.target.checked)}
            className="h-5 w-5 accent-[var(--accent)]"
          />
          Seharian penuh (tanpa jam)
        </label>

        <div className="grid gap-6 sm:grid-cols-2">
          <FieldLine
            label={form.allDay ? "Tanggal mulai" : "Mulai (WIB)"}
            type={form.allDay ? "date" : "datetime-local"}
            value={form.start}
            onChange={(e) => set("start", e.target.value)}
            error={errors.start_date}
          />
          <FieldLine
            label={form.allDay ? "Tanggal selesai" : "Selesai (WIB)"}
            type={form.allDay ? "date" : "datetime-local"}
            value={form.end}
            onChange={(e) => set("end", e.target.value)}
            optional
            error={errors.end_date}
          />
        </div>

        <FieldLine
          label="Lokasi"
          value={form.location}
          onChange={(e) => set("location", e.target.value)}
          maxLength={150}
          optional
          placeholder="Balai warga RW"
          error={errors.location}
        />

        <div>
          <label htmlFor="event-desc" className="text-[15px] text-slate-600">
            Keterangan <span className="text-[13px] text-slate-500">(boleh dikosongkan)</span>
          </label>
          <textarea
            id="event-desc"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={3}
            maxLength={2000}
            className="mt-1 w-full resize-none rounded-xl border border-slate-300 bg-transparent px-4 py-3 text-[16px] text-slate-900 outline-hidden placeholder:text-slate-400 focus:border-slate-900"
            placeholder="Apa yang perlu dibawa, siapa koordinatornya, dst."
          />
          {errors.description && <p className="mt-1.5 text-[14px] text-red-700">{errors.description}</p>}
        </div>

        <RtSelect
          scopeToViewer
          label="Untuk warga"
          value={form.target_rt}
          onChange={(v) => set("target_rt", v)}
          hint="Kegiatan tetap terlihat di kalender semua warga; notifikasi hanya dikirim ke RT tujuan."
        />

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah kegiatan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
