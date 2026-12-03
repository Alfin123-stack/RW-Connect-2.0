"use client";

import { ArrowRight } from "lucide-react";
import { ButtonLink } from "../ui/Button";
import { useAuth } from "../../hooks/useAuth";

export function HeroCTA() {
  const { isLoggedIn } = useAuth();

  if (isLoggedIn) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ButtonLink href="/dashboard" variant="primary" size="lg">
          Buka dashboard
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <ButtonLink href="/register" variant="primary" size="lg">
        Daftar gratis
      </ButtonLink>
      <ButtonLink href="/login" variant="text" size="lg">
        Masuk
        <ArrowRight className="h-4 w-4 opacity-60" aria-hidden />
      </ButtonLink>
    </div>
  );
}
