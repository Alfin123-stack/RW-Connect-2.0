"use client";

import { Lock } from "lucide-react";
import { ASPIRATION_CATEGORIES } from "../../constants";
import type { FieldErrors } from "../../hooks/useFormFields";
import type { AspirationCategory, CreateAspirationPayload } from "../../types";
import { ChoicePills } from "../ui/ChoicePills";
import { CheckboxField } from "../ui/CheckboxField";
import { FieldLine } from "../ui/FieldLine";
import { ImagePicker } from "../ui/ImagePicker";
import { TextAreaField } from "../ui/TextAreaField";
import { CONTENT_MAX, TITLE_MAX } from "./aspiration-draft";

interface AspirationFieldsProps {
  values: CreateAspirationPayload;
  errors: FieldErrors;
  set: <K extends keyof CreateAspirationPayload>(key: K, value: CreateAspirationPayload[K]) => void;
  onUploadingChange: (busy: boolean) => void;
  /** Id unik per form supaya label tidak bentrok bila dua form ada di halaman. */
  idPrefix: string;
  disabled?: boolean;
}

/** Isian aspirasi: dipakai bersama oleh form kirim baru dan form ubah. */
export function AspirationFields({ values, errors, set, onUploadingChange, idPrefix, disabled }: AspirationFieldsProps) {
  return (
    <div className="space-y-6">
      <FieldLine
        id={`${idPrefix}-title`}
        label="Judul"
        value={values.title}
        onChange={(e) => set("title", e.target.value)}
        maxLength={TITLE_MAX}
        counter
        error={errors.title}
        placeholder="Singkat dan jelas"
        disabled={disabled}
        autoFocus
      />

      <TextAreaField
        id={`${idPrefix}-content`}
        label="Isi aspirasi"
        value={values.content}
        onChange={(e) => set("content", e.target.value)}
        rows={6}
        maxLength={CONTENT_MAX}
        counter
        error={errors.content}
        placeholder="Ceritakan apa yang terjadi, di mana, dan sejak kapan"
        disabled={disabled}
      />

      <ChoicePills
        legend="Kategori"
        options={ASPIRATION_CATEGORIES}
        value={values.category}
        onChange={(v) => set("category", v as AspirationCategory)}
        disabled={disabled}
      />

      <ImagePicker
        bucket="aspirasi"
        value={values.image_url}
        onChange={(url) => set("image_url", url ?? undefined)}
        onBusyChange={onUploadingChange}
        disabled={disabled}
        hint="Foto membantu pengurus memahami masalah. Data lokasi (GPS) di foto dihapus otomatis."
      />

      <div>
        <CheckboxField
          label="Kirim tanpa menampilkan namaku"
          checked={values.is_anonymous}
          onChange={(v) => set("is_anonymous", v)}
          disabled={disabled}
        />
        {values.is_anonymous && (
          <p className="mt-2 flex items-start gap-2 rounded-xl bg-slate-900/5 px-3.5 py-3 text-[14px] leading-relaxed text-slate-700">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Pengurus RW tetap bisa melihat namamu untuk tindak lanjut. Warga lain tidak.
          </p>
        )}
      </div>
    </div>
  );
}
