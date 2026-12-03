import { useId } from "react";
import { cn } from "../../utils";
import { CharCounter } from "./CharCounter";

interface FieldLineProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  /** elemen di ujung kanan (mis. tombol lihat/sembunyikan) */
  right?: React.ReactNode;
  /** teks tetap di depan isian (mis. "RT") */
  prefix?: string;
  /** Tampilkan penghitung "n/maxLength" di sisi kanan label (butuh maxLength). */
  counter?: boolean;
  className?: string;
}

/**
 * Input "buku tamu": hanya garis bawah, label kecil di atas, tanpa ikon & tanpa bintang merah.
 * Kolom wajib dianggap default; yang tidak wajib diberi teks "(boleh dikosongkan)".
 */
export function FieldLine({
  label,
  hint,
  error,
  optional,
  right,
  prefix,
  counter,
  className,
  id,
  ...input
}: FieldLineProps) {
  const gen = useId();
  const fid = id ?? gen;
  const descId = `${fid}-desc`;
  return (
    <div className={cn("field-line", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={fid} className="flex items-baseline gap-2 text-[15px] text-slate-600">
          {label}
          {optional && <span className="text-[13px] text-slate-500">(boleh dikosongkan)</span>}
        </label>
        {counter && input.maxLength ? <CharCounter length={String(input.value ?? "").length} max={input.maxLength} /> : null}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="mr-2 text-[18px] text-slate-500" aria-hidden>
            {prefix}
          </span>
        )}
        <input
          id={fid}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? descId : undefined}
          {...input}
          className="peer h-12 w-full min-w-0 border-0 border-b-[1.5px] border-slate-300 bg-transparent px-0 text-[18px] text-slate-900 outline-hidden transition-colors duration-200 placeholder:text-slate-400 focus:border-slate-900 disabled:opacity-60 aria-invalid:border-red-600"
        />
        {right && <span className="absolute right-0 top-1/2 -translate-y-1/2">{right}</span>}
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-px left-0 h-[2px] w-full origin-left scale-x-0 bg-accent transition-transform duration-500 ease-out peer-focus:scale-x-100"
        />
      </div>
      {(error || hint) && (
        <p
          id={descId}
          role={error ? "alert" : undefined}
          className={cn("mt-1.5 text-[14px]", error ? "text-red-700" : "text-slate-500")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
