"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import { Button } from "../ui/Button";

export function SignOutButton({ variant = "ghost" }: { variant?: "ghost" | "primary" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={variant}
      size="lg"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await createClient().auth.signOut();
        router.push("/login");
        router.refresh();
      }}>
      {busy ? "Keluar…" : "Keluar"}
    </Button>
  );
}
