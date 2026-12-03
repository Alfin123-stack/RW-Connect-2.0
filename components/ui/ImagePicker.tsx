"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { uploadImage } from "../../lib/image-upload";
import type { ImageBucket } from "../../lib/validations/image";

interface ImagePickerProps {
  bucket: ImageBucket;
  /** URL gambar saat ini ('' / undefined = belum ada) */
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  hint?: string;
  disabled?: boolean;
  /** dipanggil saat proses unggah mulai/selesai, agar form bisa menonaktifkan tombol kirim */
  onBusyChange?: (busy: boolean) => void;
}

/** Pemilih foto: pratinjau, kompres otomatis (hapus EXIF), unggah ke Supabase Storage. */
export function ImagePicker({ bucket, value, onChange, label = "Foto", hint, disabled, onBusyChange }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setBusyState = (v: boolean) => {
    setBusy(v);
    onBusyChange?.(v);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusyState(true);
    try {
      onChange(await uploadImage(file, bucket));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunggah gambar.");
    } finally {
      setBusyState(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <p className="text-[15px] text-slate-600">
        {label} <span className="text-[13px] text-slate-500">(boleh dikosongkan)</span>
      </p>

      {value ? (
        <div className="relative mt-2 inline-block max-w-full overflow-hidden rounded-xl border border-slate-200">
          <img src={value} alt="Pratinjau foto" className="max-h-56 w-auto max-w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled || busy}
            aria-label="Hapus foto"
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-slate-900/80 text-ink-fg hover:bg-slate-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || busy}
          className="mt-2 flex h-24 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-slate-300 text-[15px] text-slate-600 transition-colors hover:border-slate-900 hover:text-slate-900 disabled:opacity-60">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
          {busy ? "Mengunggah…" : "Pilih foto (JPG, PNG, WebP)"}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => pick(e.target.files?.[0])}
        tabIndex={-1}
      />
      {hint && !error && <p className="mt-1.5 text-[14px] text-slate-500">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-[14px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
