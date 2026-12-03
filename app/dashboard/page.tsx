import type { Metadata } from "next";
import { getDashboardData } from "../../actions/dashboard";
import { getCurrentUserProfile } from "../../actions/users";
import { isStaffRole } from "../../utils";
import { GreetingHeading } from "../../components/dashboard/GreetingHeading";
import { StatsGrid } from "../../components/dashboard/StatsGrid";
import { QuickActions } from "../../components/dashboard/QuickActions";
import { RecentAnnouncements } from "../../components/dashboard/RecentAnnouncements";
import { UpcomingEvents } from "../../components/dashboard/UpcomingEvents";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [{ stats, recentAnnouncements, upcomingEvents }, profile] = await Promise.all([
    getDashboardData(),
    getCurrentUserProfile(),
  ]);
  const isStaff = isStaffRole(profile?.role);
  const first = profile?.full_name?.split(" ")[0] ?? "Warga";

  const summary = isStaff ? (
    <>
      Ada <b className="font-medium text-slate-900">{stats.events} kegiatan</b> mendatang dan{" "}
      <b className="font-medium text-slate-900">{stats.pendingAspirations} aspirasi</b> yang menunggu tanggapanmu.
    </>
  ) : (
    <>
      Ada <b className="font-medium text-slate-900">{stats.events} kegiatan</b> mendatang di lingkunganmu. Punya
      masukan? Tuliskan saja di bawah.
    </>
  );

  return (
    <div className="space-y-10">
      <GreetingHeading name={first} summary={summary} />
      <QuickActions isStaff={isStaff} />
      <StatsGrid stats={stats} />
      <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <RecentAnnouncements announcements={recentAnnouncements} />
        <UpcomingEvents events={upcomingEvents} />
      </div>
    </div>
  );
}
