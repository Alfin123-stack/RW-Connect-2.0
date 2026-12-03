import { cn } from "../../utils";

interface Option<V extends string> {
  value: V;
  label: string;
}

interface ChoicePillsProps<V extends string> {
  legend: string;
  options: readonly Option<V>[];
  value: V;
  onChange: (value: V) => void;
  disabled?: boolean;
  className?: string;
}

/** Pilih satu dari beberapa opsi pendek (kategori, prioritas). Tiap pil 40px, mudah diketuk. */
export function ChoicePills<V extends string>({ legend, options, value, onChange, disabled, className }: ChoicePillsProps<V>) {
  return (
    <fieldset className={className} disabled={disabled}>
      <legend className="text-[15px] text-slate-600">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-[15px] transition-colors disabled:opacity-60",
              value === o.value
                ? "border-slate-900 bg-slate-900 text-ink-fg"
                : "border-slate-300 text-slate-700 hover:border-slate-900",
            )}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
