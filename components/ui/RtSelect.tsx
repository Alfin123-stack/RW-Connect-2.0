"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { RT_OPTIONS } from "../../constants";
import { useViewer } from "../../contexts/ViewerContext";
import { isRwStaff } from "../../utils";

interface RtSelectProps {
  label?: string;
  /** '' = semua RT */
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
  hint?: string;
  disabled?: boolean;
  /** Untuk isi yang dikelola pengurus: selain pengurus RW, pilihannya dikunci ke RT sendiri */
  scopeToViewer?: boolean;
}

/** Pilihan RT tujuan. Nilai '' berarti "Semua RT". */
export function RtSelect({
  label = "Tujuan",
  value,
  onChange,
  allLabel = "Semua RT",
  hint,
  disabled,
  scopeToViewer = false,
}: RtSelectProps) {
  const id = useId();
  const viewer = useViewer();
  const lockedRt = scopeToViewer && !isRwStaff(viewer.role) && viewer.role !== null ? viewer.rt : null;

  if (lockedRt) {
    return (
      <div>
        <label htmlFor={id} className="text-[15px] text-slate-600">{label}</label>
        <select id={id} value={lockedRt} disabled className="mt-1 h-11 w-full appearance-none rounded-full border border-slate-300 bg-transparent px-4 text-[16px] text-slate-900 opacity-70">
          <option value={lockedRt}>RT {lockedRt}</option>
        </select>
        <p className="mt-1.5 text-[14px] text-slate-500">Kamu hanya bisa memilih RT-mu sendiri.</p>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="text-[15px] text-slate-600">
        {label}
      </label>
      <div className="relative mt-1">
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent pl-4 pr-10 text-[16px] text-slate-900 outline-hidden hover:border-slate-900 focus:border-slate-900 disabled:opacity-50">
          <option value="">{allLabel}</option>
          {value && !RT_OPTIONS.includes(value) && <option value={value}>RT {value}</option>}
          {RT_OPTIONS.map((rt) => (
            <option key={rt} value={rt}>
              RT {rt}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
      </div>
      {hint && <p className="mt-1.5 text-[14px] text-slate-500">{hint}</p>}
    </div>
  );
}
