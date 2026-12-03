"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import { useToast } from "../../hooks/useToast";
import { useDaypart } from "../../hooks/useDaypart";
import { greetingOf } from "../../lib/daypart";
import { FieldLine } from "../ui/FieldLine";
import { Button } from "../ui/Button";
import { PasswordLine } from "./PasswordLine";
import { useGate } from "./AuthShell";

/**
 * Masuk. Gapura di latar ikut bereaksi: sedikit terbuka saat kamu mengisi, terbuka penuh
 * saat berhasil, lalu kamu melangkah ke dashboard.
 */
export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const gate = useGate();
  const daypart = useDaypart();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Isi email dan password dulu ya.");
      return;
    }
    setError(null);
    setIsLoading(true);
    gate.setOpen(0.75);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setError("Email atau password belum tepat. Coba cek lagi.");
        showToast("error", "Belum bisa masuk", "Email atau password belum tepat.");
        gate.setOpen(0.4);
        setIsLoading(false);
        return;
      }
      gate.setOpen(1);
      showToast("success", "Berhasil masuk", "Kamu sudah masuk ke RWConnect.");
      // beri waktu gapura membuka sebelum melangkah masuk
      await new Promise((r) => setTimeout(r, 900));
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Sambungan terputus. Coba lagi.");
      gate.setOpen(0.4);
      setIsLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-[34px] leading-[1.15] text-slate-900 sm:text-[40px]">
        {greetingOf(daypart)}.
      </h1>
      <p className="mt-2 text-[17px] text-slate-600">Masuk ke balai RW-mu.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6" onFocusCapture={() => !isLoading && gate.setOpen(0.5)}>
        <FieldLine
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          inputMode="email"
          placeholder="nama@email.com"
          disabled={isLoading}
        />
        <PasswordLine
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={isLoading}
        />

        <div aria-live="polite" className="min-h-[22px] text-[15px] text-red-700">
          {error}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
          {isLoading ? "Membuka gapura…" : "Masuk"}
        </Button>
      </form>

      <div className="mt-8 space-y-2 text-[16px] text-slate-600">
        <p>
          Belum punya Kartu Warga?{" "}
          <Link href="/register" className="text-slate-900 underline decoration-accent decoration-2 underline-offset-4 hover:decoration-slate-900">
            Daftar dulu
          </Link>
        </p>
        <p className="text-[15px] text-slate-500">Lupa password? Minta Ketua RT atau pengurus RW mengaturnya ulang.</p>
      </div>
    </>
  );
}
