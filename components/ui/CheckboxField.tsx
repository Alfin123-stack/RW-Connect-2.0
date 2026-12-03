import { useId } from "react";
import { cn } from "../../utils";

interface CheckboxFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "onChange"> {
  label: string;
  description?: string;
  onChange: (checked: boolean) => void;
  className?: string;
}

/** Kotak centang 24px dengan label yang ikut bisa diketuk (tinggi minimal 44px). */
export function CheckboxField({ label, description, onChange, className, id, ...input }: CheckboxFieldProps) {
  const gen = useId();
  const fid = id ?? gen;
  return (
    <label htmlFor={fid} className={cn("flex min-h-11 cursor-pointer items-start gap-3 py-1", className)}>
      <input
        id={fid}
        type="checkbox"
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]"
        {...input}
      />
      <span className="min-w-0">
        <span className="block text-[16px] leading-snug text-slate-800">{label}</span>
        {description && <span className="mt-0.5 block text-[14px] leading-snug text-slate-500">{description}</span>}
      </span>
    </label>
  );
}
