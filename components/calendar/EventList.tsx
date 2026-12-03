"use client";

import { MapPin, Clock } from "lucide-react";
import { EVENT_CATEGORIES } from "../../constants";
import { canManageRt, cn, formatClock, formatMonthShort, formatRT, formatWeekdayLong, wibParts } from "../../utils";
import { useViewer } from "../../contexts/ViewerContext";
import { EVENT_TINT } from "./CalendarView";
import { EventActions } from "./EventActions";
import type { CalendarEvent } from "../../types";

/** Daftar kegiatan terdekat: blok tanggal serif di kiri, jenis kegiatan sebagai tint kecil. */
export function EventList({ events }: { events: CalendarEvent[] }) {
  const viewer = useViewer();
  const upcoming = events;
  return (
    <section aria-labelledby="terdekat-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 id="terdekat-title" className="text-[24px] text-slate-900">Segera</h2>
        <p className="text-[15px] text-slate-500">Kegiatan terdekat di lingkunganmu</p>
      </div>
      {upcoming.length === 0 ? (
        <p className="px-5 py-10 text-center text-[16px] text-slate-500">Belum ada kegiatan mendatang.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {upcoming.map((e) => {
            const d = new Date(e.start_date);
            const cat = EVENT_CATEGORIES.find((c) => c.value === e.category)?.label ?? e.category;
            return (
              <li key={e.id} className="flex gap-4 px-5 py-4">
                <span className="w-11 shrink-0 text-center leading-none" aria-hidden>
                  <span className="block font-serif text-[28px] text-slate-900">{wibParts(d).day}</span>
                  <span className="mt-1 block text-[12px] uppercase tracking-[0.1em] text-slate-500">{formatMonthShort(d)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("mb-1 inline-block rounded px-2 py-0.5 text-[12px]", EVENT_TINT[e.category] ?? EVENT_TINT.lainnya)}>{cat}</span>
                  <span className="block text-[17px] leading-snug text-slate-900">{e.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[14px] text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{e.is_all_day ? `${formatWeekdayLong(d)}, seharian` : `${formatWeekdayLong(d)}, ${formatClock(d).replace(".", ":")}`}</span>
                    {e.target_rt && <span>{formatRT(e.target_rt)}</span>}
                    {e.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{e.location}</span>}
                  </span>
                </span>
                {canManageRt(viewer, e.target_rt) && <EventActions event={e} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
