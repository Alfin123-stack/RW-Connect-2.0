"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import { ButtonLink, Button } from "../ui/Button";

interface NavAuthButtonProps {
  isLoggedIn: boolean;
}

export function NavAuthButton({ isLoggedIn }: NavAuthButtonProps) {
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  };

  if (isLoggedIn) {
    return (
      <div className="flex items-center gap-1.5">
        <Button variant="text" size="sm" onClick={handleLogout} title="Keluar">
          Keluar
        </Button>
        <ButtonLink href="/dashboard" variant="primary" size="sm">
          Dashboard
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link
        href="/login"
        className="rounded-full px-3 py-1.5 text-[15px] font-[430] text-slate-900 transition-opacity duration-150 hover:opacity-70">
        Masuk
      </Link>
      <ButtonLink href="/register" variant="primary" size="sm">
        Daftar
      </ButtonLink>
    </div>
  );
}
