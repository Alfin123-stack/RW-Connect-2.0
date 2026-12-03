import type { Metadata } from "next";
import { PageHeader } from "../../../components/ui/PageHeader";

import { CalendarView } from "../../../components/calendar/CalendarView";
import { EventList } from "../../../components/calendar/EventList";
import { CreateEventButton } from "../../../components/calendar/CreateEventButton";
import { getMonthEvents, getUpcomingEvents } from "../../../actions/events";
import { getCurrentUserRole } from "../../../lib/auth";

export const metadata: Metadata = { title: "Kalender Kegiatan" };
export const maxDuration = 60;

function currentMonthWib(): string {
  const wib = new Date(Date.now() + 7 * 3600 * 1000);
  return `${wib.getUTCFullYear()}-${String(wib.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>;
}) {
  const { bulan } = await searchParams;
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(bulan ?? "") ? (bulan as string) : currentMonthWib();

  const [events, upcoming, { isAdmin }] = await Promise.all([
    getMonthEvents(month),
    getUpcomingEvents(8),
    getCurrentUserRole(),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      {/* Header */}
      <PageHeader title="Kalender Kegiatan" description="Jadwal kegiatan dan acara warga" action={isAdmin ? <CreateEventButton /> : undefined} />

      {/* Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        <div className="xl:col-span-2 min-w-0 overflow-hidden">
          <CalendarView events={events} month={month} />
        </div>
        <div className="min-w-0">
          <EventList events={upcoming} />
        </div>
      </div>
    </div>
  );
}
