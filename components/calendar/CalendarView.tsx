"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  startOfWeek,
  endOfWeek,
} from "date-fns";
import { id } from "date-fns/locale";
import { canManageRt, cn, formatClock, formatRT, wibDayKey, wibMonthKey } from "../../utils";
import { useViewer } from "../../contexts/ViewerContext";
import { EVENT_CATEGORIES } from "../../constants";
import { EventActions } from "./EventActions";
import type { CalendarEvent } from "../../types";

/** Tint per jenis kegiatan (genteng · pandan · kunyit · nila) — terbaca di terang maupun gelap. */
export const EVENT_TINT: Record<string, string> = {
  rapat: "bg-pandan text-pandan-ink",
  kerja_bakti: "bg-genteng text-genteng-ink",
  posyandu: "bg-kunyit text-kunyit-ink",
  arisan: "bg-kunyit text-kunyit-ink",
  keamanan: "bg-slate-200 text-slate-800",
  sosial: "bg-blue-100 text-blue-800",
  lainnya: "bg-slate-100 text-slate-700",
};

const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

interface CalendarViewProps {
  events: CalendarEvent[];
  /** Bulan yang ditampilkan, "YYYY-MM" (dari URL ?bulan=). Data kegiatan di-fetch per bulan di server. */
  month: string;
}

// Kotak kalender adalah tanggal biasa (bukan saat tertentu), jadi dibandingkan lewat teks "YYYY-MM-DD".
const monthKey = (d: Date) => format(d, "yyyy-MM");
const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

export function CalendarView({ events, month }: CalendarViewProps) {
  const viewer = useViewer();
  const router = useRouter();
  const [isNavigating, startNav] = useTransition();
  const currentDate = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    return new Date(y, m - 1, 1);
  }, [month]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentDate);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 0 }),
    end: endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 }),
  });
  const todayKey = wibDayKey(new Date());
  const eventsOn = (d: Date) => events.filter((e) => wibDayKey(e.start_date) === dayKey(d));
  const selectedEvents = selectedDate ? eventsOn(selectedDate) : [];
  const goTo = (target: Date) => {
    const key = monthKey(target);
    startNav(() => router.push(key === wibMonthKey(new Date()) ? "/dashboard/calendar" : `/dashboard/calendar?bulan=${key}`));
  };
  const shift = (n: number) => {
    goTo(new Date(currentDate.getFullYear(), currentDate.getMonth() + n, 1));
    setSelectedDate(null);
  };

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-slate-200 bg-surface transition-opacity", isNavigating && "opacity-70")} aria-busy={isNavigating}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 px-4 py-4 sm:px-6">
        <h2 className="text-[24px] capitalize text-slate-900 sm:text-[30px]">
          {format(currentDate, "MMMM yyyy", { locale: id })}
        </h2>
        <div className="flex items-center gap-1.5">
          <button onClick={() => { goTo(new Date()); setSelectedDate(new Date()); }} className="h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-[15px] text-slate-700 hover:bg-slate-900/5">Hari ini</button>
          <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-900/5"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => shift(1)} aria-label="Bulan berikutnya" className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-900/5"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200 text-center text-[13px] text-slate-500">
        {DAYS.map((d, i) => (
          <div key={d} className={cn("py-2.5", (i === 0 || i === 6) && "text-accent/90")}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day, idx) => {
          const list = eventsOn(day);
          const inMonth = isSameMonth(day, currentDate);
          const sel = !!selectedDate && isSameDay(day, selectedDate);
          const weekend = day.getDay() === 0 || day.getDay() === 6;
          return (
            <button
              key={idx}
              onClick={() => setSelectedDate(sel ? null : day)}
              aria-label={`${format(day, "d MMMM", { locale: id })}${list.length ? `, ${list.length} kegiatan` : ""}`}
              aria-pressed={sel}
              className={cn(
                "relative flex min-h-[64px] flex-col items-stretch gap-1 border-b border-r border-slate-200 p-1.5 text-left transition-colors sm:min-h-[104px] sm:p-2 [&:nth-child(7n)]:border-r-0",
                weekend && "bg-slate-50",
                !inMonth && "opacity-40",
                sel ? "bg-kunyit/60 outline-2 -outline-offset-2 outline-slate-900" : "hover:bg-slate-100/70",
              )}>
              <span className={cn("grid h-7 w-7 place-items-center rounded-full font-serif text-[16px] leading-none", dayKey(day) === todayKey ? "bg-slate-900 text-ink-fg" : "text-slate-800")}>{format(day, "d")}</span>
              <span className="hidden flex-col gap-1 sm:flex">
                {list.slice(0, 2).map((e) => (
                  <span key={e.id} className={cn("truncate rounded px-1.5 py-0.5 text-[12px] leading-tight", EVENT_TINT[e.category] ?? EVENT_TINT.lainnya)}>{e.title}</span>
                ))}
                {list.length > 2 && <span className="px-1 text-[12px] text-slate-500">+{list.length - 2} lagi</span>}
              </span>
              {list.length > 0 && (
                <span className="mt-auto flex gap-1 sm:hidden" aria-hidden>
                  {list.slice(0, 3).map((e) => <i key={e.id} className="h-1.5 w-1.5 rounded-full bg-accent" />)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div className="swap border-t border-slate-200 bg-paper px-5 py-5 sm:px-6">
          <h3 className="font-serif text-[22px] font-normal capitalize text-slate-900">{format(selectedDate, "EEEE, d MMMM yyyy", { locale: id })}</h3>
          {selectedEvents.length === 0 ? (
            <p className="mt-2 text-[16px] text-slate-500">Tidak ada kegiatan di hari ini.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200">
              {selectedEvents.map((e) => (
                <li key={e.id} className="flex gap-4 py-3">
                  <span className={cn("mt-1 h-fit rounded px-2 py-0.5 text-[12px]", EVENT_TINT[e.category] ?? EVENT_TINT.lainnya)}>
                    {EVENT_CATEGORIES.find((c) => c.value === e.category)?.label ?? e.category}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] text-slate-900">{e.title}</span>
                    <span className="block text-[15px] text-slate-500">
                      {e.is_all_day ? "Seharian" : formatClock(e.start_date).replace(".", ":")}
                      {e.target_rt && (<><span aria-hidden> · </span>{formatRT(e.target_rt)}</>)}
                      {e.location && (<><span aria-hidden> · </span><MapPin className="mr-0.5 inline h-3.5 w-3.5" aria-hidden />{e.location}</>)}
                    </span>
                    {e.description && <span className="mt-1 block text-[15px] text-slate-600">{e.description}</span>}
                  </span>
                  {canManageRt(viewer, e.target_rt) && <EventActions event={e} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
