"use server";

import { createServerSupabaseClient } from "../lib/supabase/server";
import type { Announcement, CalendarEvent } from "../types";

interface DashboardStats {
  announcements: number;
  events: number;
  aspirations: number;
  pendingAspirations: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentAnnouncements: Announcement[];
  upcomingEvents: CalendarEvent[];
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createServerSupabaseClient();
  const now = new Date().toISOString();

  const [
    { count: announcementCount },
    { count: eventCount },
    { count: aspirationCount },
    { count: pendingCount },
    { data: recentAnnouncements },
    { data: upcomingEvents },
  ] = await Promise.all([
    supabase
      .from("announcements")
      .select("*", { count: "exact", head: true })
      .eq("is_published", true),
    supabase
      .from("events")
      .select("*", { count: "exact", head: true })
      .gte("start_date", now),
    supabase.from("aspirations_public").select("*", { count: "exact", head: true }),
    supabase
      .from("aspirations_public")
      .select("*", { count: "exact", head: true })
      .eq("status", "baru"),
    supabase
      .from("announcements")
      .select("*, author:profiles(full_name, avatar_url)")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("events")
      .select("*, organizer:profiles(full_name)")
      .gte("start_date", now)
      .order("start_date", { ascending: true })
      .limit(3),
  ]);

  return {
    stats: {
      announcements: announcementCount ?? 0,
      events: eventCount ?? 0,
      aspirations: aspirationCount ?? 0,
      pendingAspirations: pendingCount ?? 0,
    },
    recentAnnouncements: (recentAnnouncements ?? []) as Announcement[],
    upcomingEvents: (upcomingEvents ?? []) as CalendarEvent[],
  };
}
