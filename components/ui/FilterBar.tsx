"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "../../utils";

export interface FilterSelect {
  key: string;
  label: string;
  value?: string;
  options: readonly { value: string; label: string }[];
  allLabel: string;
}

/**
 * Bilah filter ringkas untuk daftar: satu kolom cari + beberapa pemilih bergaris bawah.
 * Status filter tersimpan di URL.
 */
export function FilterBar({
  placeholder,
  selects,
  hasActive,
}: {
  placeholder: string;
  selects: FilterSelect[];
  hasActive: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hasText, setHasText] = useState(!!searchParams.get("search"));

  useEffect(() => {
    const cur = searchParams.get("search") ?? "";
    if (inputRef.current && inputRef.current.value !== cur) inputRef.current.value = cur;
  }, [searchParams]);

  const update = useCallback(
    (key: string, value: string | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      params.delete("page");
      startTransition(() => router.replace(`${pathname}?${params.toString()}`));
    },
    [searchParams, pathname, router],
  );

  const onSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setHasText(v.length > 0);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => update("search", v.trim() || undefined), 350);
  };

  const clearAll = () => {
    if (inputRef.current) inputRef.current.value = "";
    setHasText(false);
    startTransition(() => router.replace(pathname));
  };

  return (
    <div
      role="search"
      className={cn(
        "flex flex-wrap items-end gap-x-8 gap-y-5 border-y border-slate-200 py-5 transition-opacity",
        isPending && "opacity-60",
      )}>
      <label className="relative min-w-[220px] flex-1">
        <span className="text-[15px] text-slate-600">Cari</span>
        <span className="relative mt-0 flex items-center">
          <Search className="pointer-events-none absolute left-0 h-[18px] w-[18px] text-slate-500" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            defaultValue={searchParams.get("search") ?? ""}
            onChange={onSearch}
            placeholder={placeholder}
            className="h-12 w-full border-0 border-b-[1.5px] border-slate-300 bg-transparent pl-7 pr-8 text-[17px] text-slate-900 outline-hidden transition-colors placeholder:text-slate-400 focus:border-slate-900 [&::-webkit-search-cancel-button]:hidden"
          />
          {hasText && (
            <button type="button" onClick={() => { if (inputRef.current) inputRef.current.value = ""; setHasText(false); update("search", undefined); }} aria-label="Hapus pencarian" className="absolute right-0 grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-900/5">
              <X className="h-4 w-4" />
            </button>
          )}
        </span>
      </label>

      {selects.map((s) => (
        <label key={s.key} className="relative w-[170px]">
          <span className="text-[15px] text-slate-600">{s.label}</span>
          <span className="relative flex items-center">
            <select
              value={s.value ?? ""}
              onChange={(e) => update(s.key, e.target.value || undefined)}
              className="h-12 w-full cursor-pointer appearance-none border-0 border-b-[1.5px] border-slate-300 bg-transparent pr-7 text-[17px] text-slate-900 outline-hidden transition-colors focus:border-slate-900">
              <option value="">{s.allLabel}</option>
              {s.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-slate-500" aria-hidden />
          </span>
        </label>
      ))}

      {hasActive && (
        <button type="button" onClick={clearAll} className="pb-3 text-[15px] text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-900">
          Hapus filter
        </button>
      )}
    </div>
  );
}
