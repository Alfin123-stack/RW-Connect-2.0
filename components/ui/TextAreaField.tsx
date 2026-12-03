import { useId } from "react";
import { cn } from "../../utils";
import { CharCounter } from "./CharCounter";
import { FieldError } from "./FieldError";

interface TextAreaFieldProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  /** Tampilkan penghitung "n/maxLength" (butuh maxLength). */
  counter?: boolean;
  className?: string;
}

/** Isian teks panjang: label di atas, teks 16px (tidak memicu zoom di iOS), galat dan penghitung di bawah. */
export function TextAreaField({ label, error, hint, optional, counter, className, id, value, maxLength, ...rest }: TextAreaFieldProps) {
  const gen = useId();
  const fid = id ?? gen;
  const descId = `${fid}-desc`;
  const length = typeof value === "string" ? value.length : 0;
  return (
    <div className={className}>
      <label htmlFor={fid} className="flex items-baseline gap-2 text-[15px] text-slate-600">
        {label}
        {optional && <span className="text-[13px] text-slate-500">(boleh dikosongkan)</span>}
      </label>
      <textarea
        id={fid}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? descId : undefined}
        {...rest}
        className={cn(
          "mt-1 w-full resize-none rounded-xl border bg-transparent px-4 py-3 text-[16px] leading-relaxed text-slate-900 outline-hidden transition-colors placeholder:text-slate-400 focus:border-slate-900",
          error ? "border-red-600" : "border-slate-300",
        )}
      />
      <div className="mt-1 flex items-start justify-between gap-3">
        <div id={descId} className="min-w-0 flex-1">
          {error ? <FieldError message={error} /> : hint ? <p className="mt-1 text-[14px] text-slate-500">{hint}</p> : null}
        </div>
        {counter && maxLength ? <CharCounter length={length} max={maxLength} className="mt-1.5 shrink-0" /> : null}
      </div>
    </div>
  );
}
