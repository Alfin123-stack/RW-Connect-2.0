import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client untuk Server Component / Server Action.
 * Next 15+: `cookies()` bersifat async. @supabase/ssr terbaru memakai getAll/setAll.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        // Server Component tidak boleh set cookie (refresh sesi dilakukan di proxy.ts)
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Dipanggil dari Server Component — aman diabaikan.
          }
        },
      },
      db: {
        schema: "public",
      },
      global: {
        headers: {
          // Identifier untuk monitoring di Supabase dashboard
          "x-app-name": process.env.NEXT_PUBLIC_APP_NAME ?? "RWConnect",
        },
      },
    },
  );
}
