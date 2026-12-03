"use client";

import { useSyncExternalStore } from "react";
import { useDaypart } from "../../hooks/useDaypart";
import { greetingOf } from "../../lib/daypart";
import { formatDateFull } from "../../utils";

const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
};
const todayLabel = () => formatDateFull(new Date());

/** Sapaan menurut jam + tanggal hari ini + satu kalimat ringkasan. */
export function GreetingHeading({ name, summary }: { name: string; summary: React.ReactNode }) {
  const daypart = useDaypart();
  const today = useSyncExternalStore(subscribe, todayLabel, () => "");
  return (
    <header>
      <p className="min-h-[22px] text-[15px] text-slate-500">{today}</p>
      <h1 className="mt-1 text-[34px] leading-[1.15] text-slate-900 sm:text-[44px]">
        {greetingOf(daypart)}, {name}.
      </h1>
      <p className="mt-3 max-w-[640px] text-[18px] leading-[1.5] text-slate-600">{summary}</p>
    </header>
  );
}
