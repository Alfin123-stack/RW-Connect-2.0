import Link from "next/link";
import { CalendarEvent } from "../../types";
import { ROUTES } from "../../constants";
import { formatClock, formatMonthShort, formatWeekdayShort, wibDayKey, wibDayStart, wibParts } from "../../utils";

const DAY = ["M", "S", "S", "R", "K", "J", "S"];
/** "Minggu ini": strip tujuh hari dengan penanda hari berkegiatan + daftar kegiatan terdekat. */
export function UpcomingEvents({ events }: { events: CalendarEvent[] }) {
  // Tujuh hari mulai hari ini menurut WIB; tiap hari diwakili awal harinya (00:00 WIB).
  const todayStart = new Date(wibDayStart(wibDayKey(new Date()))).getTime();
  const days = Array.from({ length: 7 }, (_, i) => new Date(todayStart + i * 24 * 3600 * 1000));
  return (
    <section aria-labelledby="minggu-title">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="minggu-title" className="text-[26px] text-slate-900">Minggu ini</h2>
        <Link href={ROUTES.CALENDAR} className="inline-flex min-h-10 items-center text-[15px] text-slate-600 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900">
          Kalender
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5">
        <div className="grid grid-cols-7 gap-1.5 text-center" role="list" aria-label="Tujuh hari ke depan">
          {days.map((d, i) => {
            const has = events.some((e) => wibDayKey(e.start_date) === wibDayKey(d));
            return (
              <div key={i} role="listitem" className={`rounded-lg py-2 ${i === 0 ? "bg-slate-900 text-ink-fg" : "bg-slate-100 text-slate-700"}`}>
                <span className="block text-[12px] opacity-70">{DAY[wibParts(d).weekday]}</span>
                <span className="block font-serif text-[20px] leading-tight">{wibParts(d).day}</span>
                <span className={`mx-auto mt-1 block h-1.5 w-1.5 rounded-full ${has ? "bg-accent" : "bg-transparent"}`} aria-label={has ? "ada kegiatan" : undefined} />
              </div>
            );
          })}
        </div>

        {events.length === 0 ? (
          <p className="mt-5 text-[16px] text-slate-500">Belum ada kegiatan. Hari-hari ini lengang.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {events.map((e) => {
              const d = new Date(e.start_date);
              return (
                <li key={e.id} className="flex items-start gap-4 py-3.5">
                  <span className="w-12 shrink-0 text-[14px] leading-snug text-slate-500">
                    {formatWeekdayShort(d)}
                    <span className="block text-slate-900">{wibParts(d).day} {formatMonthShort(d)}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[17px] leading-snug text-slate-900">{e.title}</span>
                    <span className="block text-[14px] text-slate-500">
                      {formatClock(d)}
                      {e.location ? ` · ${e.location}` : ""}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
